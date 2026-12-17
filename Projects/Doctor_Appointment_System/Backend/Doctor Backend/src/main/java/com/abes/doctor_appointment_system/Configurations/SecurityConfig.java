package com.abes.doctor_appointment_system.Configurations;

import com.abes.doctor_appointment_system.JwtAuthenticationFilter.JwtAuthenticationFilter;
import com.abes.doctor_appointment_system.Service.CustomUserDetailService;
import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {
    @Bean
    public DaoAuthenticationProvider authenticationProvider(
            CustomUserDetailService userDetailsService,
            PasswordEncoder passwordEncoder) {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder);

        return provider;}

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            DaoAuthenticationProvider authenticationProvider, JwtAuthenticationFilter jwtAuthenticationFilter) throws Exception {
        http
                .cors(Customizer.withDefaults())   // NEW
                .csrf(csrf -> csrf.disable())

                .authenticationProvider(authenticationProvider)

                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                )

                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )

                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Swagger access
                        .requestMatchers(
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/v3/api-docs/**"
                        ).permitAll()

                        // Public APIs
                        .requestMatchers(
                                "/patient/api/patientRegistration",
                                "/users/api/login",
                                "/speciality/api/getAll",
                                "/speciality/api/getById/{id}"
                        ).permitAll()

                        // Admin AND Patient
                        .requestMatchers(
                                "/api/doctors/speciality/{id}"
                        ).hasAnyRole("ADMIN", "PATIENT")

                        // Admin APIs
                        .requestMatchers(
                                "/speciality/api/add",
                                "/api/doctors/add",
                                "/api/doctors/update/{id}",
                                "/Slot/api/addSlot",
                                "/appointment/api/report",
                                "/speciality/api/updateById/{id}"
                        ).hasRole("ADMIN")

                        // Patient APIs
                        .requestMatchers(
                                "/api/doctors/{id}",
                                "/Slot/api/getDoctorsSlotByDateAndId/{id}",
                                "/appointment/api/book/{slotId}",
                                "/appointment/api/cancel/{appointmentId}",
                                "/appointment/api/myAppointments",
                                "/api/doctors/speciality/{id}/mode/{mode}",
                                "/Slot/api/getParticularDoctorSlot/{doctorId}"
                        ).hasRole("PATIENT")

                        // Doctor APIs
                        .requestMatchers(
                                "/appointment/api/doctorAppointments",
                                "/appointment/api/updateStatus/{appointmentId}"
                        ).hasRole("DOCTOR")
                        .anyRequest().authenticated()
                );
//        .httpBasic(Customizer.withDefaults());

        return http.build();
    }

    @Bean
    public org.springframework.web.cors.CorsConfigurationSource corsConfigurationSource() {
        var config = new org.springframework.web.cors.CorsConfiguration();
        config.setAllowedOrigins(java.util.List.of(
                "http://localhost:5173",
                "http://localhost:3000",
                "https://doctor-appointment-system-eight-henna.vercel.app"));
        config.setAllowedMethods(java.util.List.of("GET", "POST", "PUT", "OPTIONS"));
        config.setAllowedHeaders(java.util.List.of("Authorization", "Content-Type"));

        var source = new org.springframework.web.cors.UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {

        return config.getAuthenticationManager();
    }

}
