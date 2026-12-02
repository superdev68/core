package com.examplesimpleshop.ecommerce.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum TemplateStatus {
    draft,
    published,
    archived;

    @JsonValue
    public String toValue() {
        return this.name();
    }

    @JsonCreator
    public static TemplateStatus fromValue(String value) {
        if (value == null || value.isBlank()) {
            return draft;
        }
        return TemplateStatus.valueOf(value.trim().toLowerCase());
    }
}
