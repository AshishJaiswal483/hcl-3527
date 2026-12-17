package com.abes.doctor_appointment_system;

import com.abes.doctor_appointment_system.Entity.User;
import com.abes.doctor_appointment_system.Repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootApplication
public class DoctorAppointmentSystemApplication {

	public static void main(String[] args) {
		SpringApplication.run(DoctorAppointmentSystemApplication.class, args);
	}

	// Creates the admin account on startup if it does not exist yet
	@Bean
	CommandLineRunner createAdmin(UserRepository userRepository, PasswordEncoder passwordEncoder) {
		return args -> {
			String email = "admin@medibook.com";
			if (userRepository.findByEmail(email).isEmpty()) {
				User admin = new User();
				admin.setEmail(email);
				admin.setPassword(passwordEncoder.encode("admin123"));
				admin.setRole("ADMIN");
				userRepository.save(admin);
				System.out.println("Admin created: " + email);
			}
		};
	}
}


