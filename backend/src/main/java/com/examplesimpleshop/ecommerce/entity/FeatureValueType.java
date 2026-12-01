package com.examplesimpleshop.ecommerce.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum FeatureValueType {
    TEXT("text"),
    BOOLEAN("boolean"),
    NUMBER("number");

    private final String dbValue;

    FeatureValueType(String dbValue) {
        this.dbValue = dbValue;
    }

    @JsonValue
    public String getDbValue() {
        return dbValue;
    }

    @JsonCreator
    public static FeatureValueType fromValue(String value) {
        if (value == null || value.isBlank()) {
            return TEXT;
        }
        for (FeatureValueType type : values()) {
            if (type.dbValue.equalsIgnoreCase(value.trim()) || type.name().equalsIgnoreCase(value.trim())) {
                return type;
            }
        }
        throw new IllegalArgumentException("Loại giá trị tính năng không hợp lệ: " + value);
    }
}
