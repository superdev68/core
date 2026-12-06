package com.examplesimpleshop.ecommerce.dto.template;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TemplateOrderRequest {

    @NotNull(message = "Vui lòng đăng nhập để đặt template.")
    private Long userId;

    @Size(max = 50, message = "Số điện thoại không hợp lệ.")
    private String phone;

    @Size(max = 255, message = "Họ tên không được vượt quá 255 ký tự.")
    private String customerName;

    @Email(message = "Email không đúng định dạng.")
    @Size(max = 255, message = "Email không được vượt quá 255 ký tự.")
    private String email;

    @Size(max = 1000, message = "Ghi chú không được vượt quá 1000 ký tự.")
    private String note;

    /**
     * CONTACT: đặt hàng, admin liên hệ sau (mặc định)
     * WALLET: thanh toán trực tiếp bằng số dư ví
     */
    @Size(max = 20)
    private String paymentMethod = "CONTACT";
}
