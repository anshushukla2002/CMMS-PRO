package com.cmmspro.backend.dto;

import lombok.Data;
import java.util.List;

@Data
public class BatchResponse {
    private int success;
    private int failed;
    private List<String> errors;
}