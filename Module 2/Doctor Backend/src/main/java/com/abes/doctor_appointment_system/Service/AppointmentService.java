package com.abes.doctor_appointment_system.Service;

import com.abes.doctor_appointment_system.DTO.AppointmentReportResponse;
import com.abes.doctor_appointment_system.DTO.DoctorsAppointmentResponse;
import com.abes.doctor_appointment_system.DTO.PatientsAppointmentResponse;
import com.abes.doctor_appointment_system.Entity.Appointment;
import com.abes.doctor_appointment_system.Entity.Doctors;
import com.abes.doctor_appointment_system.Entity.DoctorsSlot;
import com.abes.doctor_appointment_system.Entity.Patient;
import com.abes.doctor_appointment_system.Repository.AppointmentRepository;
import com.abes.doctor_appointment_system.Repository.DoctorsRepository;
import com.abes.doctor_appointment_system.Repository.DoctorsSlotRepository;
import com.abes.doctor_appointment_system.Repository.PatientsRepositoty;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class AppointmentService {
    private final AppointmentRepository appointmentRepository;
    private final DoctorsSlotRepository doctorsSlotRepository;
    private final PatientsRepositoty patientsRepositoty;
    private final DoctorsRepository doctorsRepository;
    private final EmailService emailService;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            DoctorsSlotRepository doctorsSlotRepository,
            PatientsRepositoty patientsRepositoty,
            DoctorsRepository doctorsRepository,
            EmailService emailService) {

        this.appointmentRepository = appointmentRepository;
        this.doctorsSlotRepository = doctorsSlotRepository;
        this.patientsRepositoty = patientsRepositoty;
        this.doctorsRepository = doctorsRepository;
        this.emailService = emailService;
    }

    // ---------------------------------------------------------------
    // Email helpers
    // ---------------------------------------------------------------
    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter TIME_FMT =
            DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH);

    /** Builds the appointment details block (doctor, date, day, time, online/offline, fee). */
    private String details(Appointment a) {
        DoctorsSlot slot = a.getSlot();
        Doctors doctor = slot.getDoctors();

        String day = slot.getDate().getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);
        String mode = "ONLINE".equalsIgnoreCase(doctor.getAppointmentMode())
                ? "Online consultation"
                : "Offline (in-clinic) visit";

        return "Appointment ID : " + a.getId() + "\n"
                + "Doctor         : " + doctor.getDoctorName() + "\n"
                + "Date           : " + slot.getDate().format(DATE_FMT) + " (" + day + ")\n"
                + "Time           : " + slot.getStartTime().format(TIME_FMT)
                + " - " + slot.getEndTime().format(TIME_FMT) + "\n"
                + "Mode           : " + mode + "\n"
                + "Consultation fee: Rs. " + a.getConsultationFee() + "\n";
    }

    private void sendMail(Appointment a, String subject, String message) {
        String to = a.getPatient().getUser().getEmail();
        String body = "Hello " + a.getPatient().getPatientName() + ",\n\n"
                + message + "\n\n"
                + details(a)
                + "\nRegards,\nMediBook Team";
        emailService.sendAfterCommit(to, subject, body);
    }

    // ---------------------------------------------------------------
    // Book
    // ---------------------------------------------------------------
    @Transactional
    public Appointment bookAppointment(Long slotId, String email) {

        // 1. Find the selected slot
        DoctorsSlot slot = doctorsSlotRepository.findByIdForBooking(slotId)
                .orElseThrow(() ->
                        new RuntimeException("Slot does not exist"));

        // 2. Check whether the slot date/time is in the future
        LocalDate today = LocalDate.now();
        LocalTime currentTime = LocalTime.now();

        if (slot.getDate().isBefore(today) ||
                (slot.getDate().isEqual(today) &&
                        !slot.getStartTime().isAfter(currentTime))) {

            throw new RuntimeException("Cannot book a past slot");
        }

        // 3. Check whether the slot is already booked
        boolean alreadyBooked =
                appointmentRepository.existsBySlot_IdAndStatus(slotId, "BOOKED")
                        || appointmentRepository.existsBySlot_IdAndStatus(slotId, "CONFIRMED")
                        || appointmentRepository.existsBySlot_IdAndStatus(slotId, "COMPLETED");

        if (alreadyBooked) {
            throw new RuntimeException("Slot is already booked");
        }

        // 4. Find patient using logged-in user's email
        Patient patient = patientsRepositoty.findByUser_Email(email);

        if (patient == null) {
            throw new RuntimeException("Patient profile not found");
        }

        // 5. Create appointment
        Appointment appointment = new Appointment();

        patient.addAppointment(appointment);
        slot.addAppointment(appointment);
        appointment.setStatus("BOOKED");
        appointment.setConsultationFee(slot.getDoctors().getConsultationFee());

        // 6. Save appointment
        Appointment saved = appointmentRepository.save(appointment);

        // 7. Email the patient
        sendMail(saved, "Appointment booked - MediBook",
                "Your appointment has been booked successfully. "
                        + "The doctor will confirm it shortly.");

        return saved;
    }

    // ---------------------------------------------------------------
    // Cancel (by patient)
    // ---------------------------------------------------------------
    @Transactional
    public void cancelAppointment(Long appointmentId, String email) {

        Appointment appointment =
                appointmentRepository.findById(appointmentId)
                        .orElseThrow(() ->
                                new RuntimeException("Appointment not found"));

        // Check that this appointment belongs to logged-in patient
        if (!appointment.getPatient().getUser().getEmail().equals(email)) {
            throw new RuntimeException("You cannot cancel this appointment");
        }

        if (!appointment.getStatus().equals("BOOKED")) {
            throw new RuntimeException("Appointment is not active");
        }

        appointment.setStatus("CANCELLED");

        appointmentRepository.save(appointment);

        sendMail(appointment, "Appointment cancelled - MediBook",
                "As per your request, your appointment has been cancelled.");
    }


    public List<PatientsAppointmentResponse> getMyAppointments(String email) {

        // 1. Find logged-in patient
        Patient patient = patientsRepositoty.findByUser_Email(email);
        if (patient == null) {
            throw new RuntimeException("Patient profile not found");
        }
        // 2. Find all appointments of this patient
        List<Appointment> appointments =
                appointmentRepository.findByPatient_Id(patient.getId());

        // 3. Convert Appointment into AppointmentResponse
        return appointments.stream()
                .map(appointment -> new PatientsAppointmentResponse(
                        appointment.getId(),
                        appointment.getSlot().getDoctors().getDoctorName(),
                        appointment.getSlot().getDate(),
                        appointment.getSlot().getStartTime(),
                        appointment.getSlot().getEndTime(),
                        appointment.getStatus()
                ))
                .toList();
    }

    public List<DoctorsAppointmentResponse> getDoctorAppointments(String email) {

        // 1. Find doctor using logged-in emai
        Optional<Doctors> doctor = doctorsRepository.findByUser_Email(email);
        if (doctor.isEmpty()) {
            throw new RuntimeException("Doctor profile not found");
        }

        // 2. Fetch appointments using doctor ID
        List<Appointment> appointments =
                appointmentRepository.findBySlot_Doctors_Id(doctor.get().getId());

        // 3. Convert Appointment entity into DTO
        return appointments.stream()
                .map(appointment -> new DoctorsAppointmentResponse(
                        appointment.getId(),
                        appointment.getPatient().getPatientName(),
                        appointment.getSlot().getDate(),
                        appointment.getSlot().getStartTime(),
                        appointment.getSlot().getEndTime(),
                        appointment.getStatus()
                ))
                .toList();
    }


    // ---------------------------------------------------------------
    // Doctor: confirm / complete / cancel
    // ---------------------------------------------------------------
    @Transactional
    public void updateAppointmentStatus(
            Long appointmentId,
            String status,
            String email) {

        // 1. Find appointment
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() ->
                        new RuntimeException("Appointment not found"));

        // 2. Check whether this appointment belongs to logged-in doctor
        String doctorEmail = appointment.getSlot()
                .getDoctors()
                .getUser()
                .getEmail();

        if (!doctorEmail.equals(email)) {
            throw new RuntimeException(
                    "You cannot update another doctor's appointment");
        }

        // 3. Validate requested status
        if (!status.equals("CONFIRMED")
                && !status.equals("COMPLETED")
                && !status.equals("CANCELLED")) {
            throw new RuntimeException("Invalid appointment status");
        }

        // 4. Check valid status transition
        String current = appointment.getStatus();

        if (status.equals("CONFIRMED") && !current.equals("BOOKED")) {
            throw new RuntimeException("Only BOOKED appointments can be confirmed");
        }

        if (status.equals("COMPLETED") && !current.equals("CONFIRMED")) {
            throw new RuntimeException("Only CONFIRMED appointments can be completed");
        }

        if (status.equals("CANCELLED")
                && !current.equals("BOOKED") && !current.equals("CONFIRMED")) {
            throw new RuntimeException("Only BOOKED or CONFIRMED appointments can be cancelled");
        }

        // 5. Update status
        appointment.setStatus(status);

        appointmentRepository.save(appointment);

        // 6. Email the patient
        switch (status) {
            case "CONFIRMED" -> sendMail(appointment, "Appointment confirmed - MediBook",
                    "Good news! Your appointment has been confirmed by the doctor.");
            case "COMPLETED" -> sendMail(appointment, "Appointment completed - MediBook",
                    "Your appointment has been marked as completed. "
                            + "Thank you for choosing MediBook. We wish you good health!");
            case "CANCELLED" -> sendMail(appointment, "Appointment cancelled by doctor - MediBook",
                    "We are sorry. Your appointment has been cancelled by the doctor.\n"
                            + "Your consultation fee of Rs. " + appointment.getConsultationFee()
                            + " will be refunded within 7 days.\n"
                            + "You can book another slot anytime.");
            default -> { }
        }
    }

    public AppointmentReportResponse getAppointmentReport(
            LocalDate startDate, LocalDate endDate) {

        if (startDate == null || endDate == null) {
            throw new RuntimeException("Start date and end date are required");
        }

        if (startDate.isAfter(endDate)) {
            throw new RuntimeException("Start date cannot be after end date");
        }

        List<Appointment> appointments =
                appointmentRepository.findBySlot_DateBetween(
                        startDate, endDate);

        long totalAppointments = appointments.size();

        long completedAppointments = appointments.stream()
                .filter(a -> "COMPLETED".equals(a.getStatus()))
                .count();

        long cancelledAppointments = appointments.stream()
                .filter(a -> "CANCELLED".equals(a.getStatus()))
                .count();

        BigDecimal onlineRevenue = BigDecimal.ZERO;
        BigDecimal offlineRevenue = BigDecimal.ZERO;

        for (Appointment a : appointments) {

            if ("COMPLETED".equals(a.getStatus())) {

                BigDecimal fee = a.getConsultationFee();

                if (fee == null) {
                    fee = BigDecimal.ZERO;
                }

                String mode = a.getSlot()
                        .getDoctors().getAppointmentMode();

                if ("ONLINE".equalsIgnoreCase(mode)) {

                    onlineRevenue = onlineRevenue.add(fee);

                } else if ("OFFLINE".equalsIgnoreCase(mode)) {

                    offlineRevenue = offlineRevenue.add(fee);

                } else {
                    throw new RuntimeException(
                            "Invalid appointment mode for appointment ID: "
                                    + a.getId());
                }
            }
        }

        BigDecimal totalRevenue = onlineRevenue.add(offlineRevenue);

        return new AppointmentReportResponse(
                totalAppointments,
                completedAppointments,
                cancelledAppointments,
                onlineRevenue,
                offlineRevenue,
                totalRevenue
        );
    }

}
