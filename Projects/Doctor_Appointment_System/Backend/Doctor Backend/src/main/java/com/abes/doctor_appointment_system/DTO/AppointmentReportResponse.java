package com.abes.doctor_appointment_system.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.math.BigDecimal;

@Data
@AllArgsConstructor
public class AppointmentReportResponse {

    private long totalAppointments;
    private long completedAppointments;
    private long cancelledAppointments;

    private BigDecimal onlineRevenue;
    private BigDecimal offlineRevenue;
    private BigDecimal totalRevenue;
}
