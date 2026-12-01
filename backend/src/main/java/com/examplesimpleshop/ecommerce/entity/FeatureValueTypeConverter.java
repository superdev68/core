package com.examplesimpleshop.ecommerce.entity;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class FeatureValueTypeConverter implements AttributeConverter<FeatureValueType, String> {

    @Override
    public String convertToDatabaseColumn(FeatureValueType attribute) {
        return attribute == null ? FeatureValueType.TEXT.getDbValue() : attribute.getDbValue();
    }

    @Override
    public FeatureValueType convertToEntityAttribute(String dbData) {
        return FeatureValueType.fromValue(dbData);
    }
}
