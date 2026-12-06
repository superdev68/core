package com.examplesimpleshop.ecommerce.dto.wallet;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateWalletTopupRequest {

    @JsonAlias("user_id")
    private Long userId;

    @NotNull(message = "Số tiền nạp không được để trống.")
    @Min(value = 2000, message = "Số tiền nạp tối thiểu là 2.000đ.")
    @JsonAlias("amount_vnd")
    private Long amount;

    @JsonAlias("invoice_info")
    private WalletTopupInvoiceInfo invoiceInfo;
}
