package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.security.ForbiddenException;
import com.examplesimpleshop.ecommerce.security.UnauthorizedException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(UnauthorizedException.class)
    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public Map<String, String> handleUnauthorized(UnauthorizedException ex) {
        return Map.of("message", ex.getMessage());
    }

    @ExceptionHandler(ForbiddenException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public Map<String, String> handleForbidden(ForbiddenException ex) {
        return Map.of("message", ex.getMessage());
    }

    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleBadRequest(RuntimeException ex) {
        return Map.of("message", ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .orElse("Invalid request data.");

        Map<String, String> response = new HashMap<>();
        response.put("message", message);
        return response;
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleDatabaseConstraint(DataIntegrityViolationException ex) {
        String msg = ex.getMostSpecificCause() != null ? ex.getMostSpecificCause().getMessage() : ex.getMessage();
        if (msg != null) {
            String lower = msg.toLowerCase();
            if (lower.contains("out of range") || lower.contains("data truncation")) {
                return Map.of("message", "Giá trị dữ liệu vượt quá giới hạn cho phép (ví dụ: giá tiền hoặc số lượng quá lớn).");
            }
            if (lower.contains("foreign key") || lower.contains("cannot delete or update a parent row")) {
                return Map.of("message", "Bản ghi này đang được sử dụng bởi dữ liệu khác và không thể xóa.");
            }
            if (lower.contains("duplicate entry")) {
                return Map.of("message", "Dữ liệu bị trùng lặp với bản ghi đã tồn tại trong hệ thống.");
            }
        }
        return Map.of("message", "Dữ liệu không hợp lệ hoặc vi phạm ràng buộc cơ sở dữ liệu.");
    }

    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public Map<String, String> handleUnexpected(Exception ex) {
        return Map.of("message", "An unexpected server error occurred.");
    }
}
