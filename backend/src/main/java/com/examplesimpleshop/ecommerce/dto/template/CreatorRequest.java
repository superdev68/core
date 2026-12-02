package com.examplesimpleshop.ecommerce.dto.template;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreatorRequest {

    @NotBlank(message = "Tên tác giả (Creator) không được để trống.")
    @Size(max = 150)
    private String name;

    @Size(max = 150)
    private String slug;

    @Size(max = 500)
    private String avatarUrl;

    @Size(max = 500)
    private String profileUrl;
}
