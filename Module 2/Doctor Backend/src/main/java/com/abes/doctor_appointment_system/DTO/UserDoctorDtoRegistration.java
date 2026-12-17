package com.abes.doctor_appointment_system.DTO;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;        // NEW
import java.math.BigDecimal;                           // NEW

public class UserDoctorDtoRegistration {

    @NotBlank(message = "Doctor name cannot be blank")
    private String doctorName;

    @NotBlank(message = "Email cannot be blank")
    @Email(message = "Enter a valid email")
    private String email;

    @NotBlank(message = "Password cannot be blank")
    private String password;

    @NotNull(message = "Speciality cannot be null")
    private Long specialityId;

    @NotBlank(message = "Appointment mode cannot be blank")
    @Pattern(regexp = "ONLINE|OFFLINE",
            message = "Mode must be ONLINE or OFFLINE")
    private String appointmentMode;

    @NotNull(message = "Fee is required")               // NEW
    @Positive(message = "Fee must be more than 0")      // NEW
    private BigDecimal consultationFee;                 // NEW

    public String getDoctorName() {
        return doctorName;
    }

    public void setDoctorName(String doctorName) {
        this.doctorName = doctorName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public Long getSpecialityId() {
        return specialityId;
    }

    public void setSpecialityId(Long specialityId) {
        this.specialityId = specialityId;
    }

    public String getAppointmentMode() {
        return appointmentMode;
    }

    public void setAppointmentMode(String appointmentMode) {
        this.appointmentMode = appointmentMode;
    }

    // NEW
    public BigDecimal getConsultationFee() {
        return consultationFee;
    }

    // NEW
    public void setConsultationFee(BigDecimal consultationFee) {
        this.consultationFee = consultationFee;
    }
}
