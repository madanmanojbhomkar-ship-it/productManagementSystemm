package com.example.productmanagement;

import java.io.IOException;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.boot.web.servlet.context.ServletWebServerApplicationContext;
import org.springframework.context.event.EventListener;
import org.springframework.beans.factory.annotation.Value;

@SpringBootApplication
public class ProductManagementApplication {
    @Value("${app.open-browser:true}")
    private boolean openBrowser;

    public static void main(String[] args) {
        SpringApplication.run(ProductManagementApplication.class, args);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void openBrowser(ApplicationReadyEvent event) {
        if (!openBrowser) return;
        if (!(event.getApplicationContext() instanceof ServletWebServerApplicationContext context)) return;
        String url = "http://localhost:" + context.getWebServer().getPort() + "/";
        System.out.println("Product Management System: " + url);
        if (!System.getProperty("os.name", "").toLowerCase(java.util.Locale.ROOT).startsWith("windows")) return;
        try {
            new ProcessBuilder("rundll32", "url.dll,FileProtocolHandler", url).start();
        } catch (IOException | SecurityException ex) {
            System.out.println("Browser could not be opened automatically. Open " + url);
        }
    }
}
