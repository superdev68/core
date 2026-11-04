package com.examplesimpleshop.ecommerce.dto;

public class RegisterResponse {

    private String name;

    public RegisterResponse() {
    }

    public RegisterResponse(String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}

