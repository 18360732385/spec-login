package com.ai.spec.login.service;

import com.ai.spec.login.model.dto.PingData;

/**
 * 描述：Ping 业务接口。
 * 作者：spec-login
 * 创建时间：2026-04-22
 */
public interface PingService {

    /**
     * 构建 ping 结果。
     *
     * @return ping 数据
     */
    PingData buildPong();
}
