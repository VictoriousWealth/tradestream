package com.tradestream.auth.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RefreshRequest {

    @com.fasterxml.jackson.annotation.JsonAlias("refresh_token")
    private String refreshToken;

}
