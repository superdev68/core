package com.examplesimpleshop.ecommerce.dto.wallet;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminAdjustWalletRequest {

    @NotNull(message = "Số tiền điều chỉnh không được để trống.")
    private Long amount;

    @NotBlank(message = "Vui lòng nhập lý do điều chỉnh số dư.")
    private String description;
}
