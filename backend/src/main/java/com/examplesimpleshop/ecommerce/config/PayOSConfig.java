package com.examplesimpleshop.ecommerce.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import vn.payos.PayOS;

@Configuration
public class PayOSConfig {
    @Value("${payos.client-id:test-client-id}")
    private String clientId;

    @Value("${payos.api-key:test-api-key}")
    private String apiKey;

    @Value("${payos.checksum-key:test-checksum-key}")
    private String checksumKey;

    @Bean
    public PayOS payOS() {
        return new PayOS(clientId, apiKey, checksumKey);
    }
}
