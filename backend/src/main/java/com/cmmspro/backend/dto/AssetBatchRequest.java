package com.cmmspro.backend.dto;

import com.cmmspro.backend.model.Asset;
import lombok.Data;
import java.util.List;

@Data
public class AssetBatchRequest {
    private List<Asset> assets;
}