package com.examplesimpleshop.ecommerce.ext;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Component
@Slf4j
public class ZaloBotClient {

    private final RestClient restClient;
    private final String token;
    private final String groupChatId;

    public ZaloBotClient(@Value("${zalo.bot.token}") String token,
                         @Value("${zalo.bot.group-chat-id}") String groupChatId) {
        this.token = token;
        this.groupChatId = groupChatId;
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(3000);
        f.setReadTimeout(5000);
        this.restClient = RestClient.builder()
                .baseUrl("https://bot-api.zaloplatforms.com")
                .requestFactory(f)
                .build();
    }

    public void sendToGroup(String text) {
        String res = restClient.post()
                .uri("/bot{token}/sendMessage", token)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("chat_id", groupChatId, "text", text))
                .retrieve()
                .body(String.class);
        log.debug("Zalo response: {}", res);
    }
}