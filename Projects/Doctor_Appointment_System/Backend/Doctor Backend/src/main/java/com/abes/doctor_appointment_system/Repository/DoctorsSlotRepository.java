package com.abes.doctor_appointment_system.Repository;

import com.abes.doctor_appointment_system.Entity.Doctors;
import com.abes.doctor_appointment_system.Entity.DoctorsSlot;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface DoctorsSlotRepository
        extends JpaRepository<DoctorsSlot, Long> {

    // Find all slots of a doctor on a particular date
    List<DoctorsSlot> findByDoctors_IdAndDate(
            Long doctorId, LocalDate date);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from DoctorsSlot s where s.id = :id")
    Optional<DoctorsSlot> findByIdForBooking(@Param("id") Long id);

}
