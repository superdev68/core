package com.examplesimpleshop.ecommerce.dto;

import com.examplesimpleshop.ecommerce.entity.ShareChannel;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ShareEventRequest {

    @NotNull(message = "Kênh chia sẻ không được để trống")
    private ShareChannel channel;
}

