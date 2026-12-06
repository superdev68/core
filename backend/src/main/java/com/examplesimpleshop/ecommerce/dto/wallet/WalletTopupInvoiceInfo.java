package com.examplesimpleshop.ecommerce.dto.wallet;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class WalletTopupInvoiceInfo {

    @JsonAlias("buyer_name")
    private String buyerName;

    @JsonAlias("tax_code")
    private String taxCode;

    private String address;

    private String email;
}
