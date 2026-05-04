package com.ai.spec.login.service;

import com.ai.spec.login.model.dto.HealthData;

/**
 * 描述：健康检查业务接口。
 * 作者：spec-login
 * 创建时间：2026-04-22
 */
public interface HealthService {

    /**
     * 构建健康检查结果。
     *
     * @return 健康数据
     */
    HealthData buildHealth();
}
