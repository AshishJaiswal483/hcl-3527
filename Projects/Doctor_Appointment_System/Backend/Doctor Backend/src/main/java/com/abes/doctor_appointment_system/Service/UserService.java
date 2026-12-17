package com.abes.doctor_appointment_system.Service;

import com.abes.doctor_appointment_system.Repository.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
public class UserService{
    private final UserRepository userRepository;
    private  final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public UserService(UserRepository userRepository, AuthenticationManager authenticationManager,JwtService jwtService){
        this.userRepository=userRepository;
        this.authenticationManager=authenticationManager;
        this.jwtService=jwtService;
    }

    public String Login(String userName,String password){
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(userName,password)
        );
        String role = auth.getAuthorities().iterator().next().getAuthority();
        return jwtService.generateToken(userName, role);
    }
}
