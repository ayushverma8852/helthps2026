package com.healthnavigator;

import com.healthnavigator.config.DatabaseEnvironmentValidator;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class HealthNavigatorApplication {

    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(HealthNavigatorApplication.class);
        app.addListeners(new DatabaseEnvironmentValidator());
        app.run(args);
    }
}
