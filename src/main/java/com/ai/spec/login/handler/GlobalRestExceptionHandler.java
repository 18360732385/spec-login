package com.ai.spec.login.handler;

import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.exception.BaseApiException;
import com.ai.spec.login.model.dto.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * 描述：全局 REST 异常处理，将异常映射为统一 ApiResponse。
 * 作者：spec-login
 * 创建时间：2026-04-22
 */
@RestControllerAdvice
public class GlobalRestExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalRestExceptionHandler.class);

    private final Environment environment;

    public GlobalRestExceptionHandler(Environment environment) {
        this.environment = environment;
    }

    @ExceptionHandler(BaseApiException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleBaseApi(BaseApiException ex, HttpServletRequest request) {
        log.warn("业务异常: path={} code={}", request.getRequestURI(), ex.getErrorCode().getCode(), ex);
        return build(ex.getErrorCode(), ex.resolveMessage(), detailsBody(ex));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleBind(MethodArgumentNotValidException ex,
                                                                      HttpServletRequest request) {
        log.warn("参数校验失败: path={}", request.getRequestURI(), ex);
        List<Map<String, Object>> fieldErrors = new ArrayList<>();
        for (FieldError fe : ex.getBindingResult().getFieldErrors()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("field", fe.getField());
            row.put("rejected", fe.getRejectedValue());
            row.put("message", fe.getDefaultMessage());
            fieldErrors.add(row);
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("fieldErrors", fieldErrors);
        return build(ErrorCode.VALIDATION_FAILED, ErrorCode.VALIDATION_FAILED.getDefaultMessage(), data);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleConstraint(ConstraintViolationException ex,
                                                                             HttpServletRequest request) {
        log.warn("约束校验失败: path={}", request.getRequestURI(), ex);
        List<Map<String, Object>> fieldErrors = ex.getConstraintViolations().stream().map(v -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("field", v.getPropertyPath() == null ? null : v.getPropertyPath().toString());
            row.put("rejected", v.getInvalidValue());
            row.put("message", v.getMessage());
            return row;
        }).collect(Collectors.toList());
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("fieldErrors", fieldErrors);
        return build(ErrorCode.VALIDATION_FAILED, ErrorCode.VALIDATION_FAILED.getDefaultMessage(), data);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleNotReadable(HttpMessageNotReadableException ex,
                                                                              HttpServletRequest request) {
        log.warn("请求体不可读: path={}", request.getRequestURI(), ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("hint", "JSON 语法错误或类型不匹配");
        return build(ErrorCode.JSON_PARSE_ERROR, ErrorCode.JSON_PARSE_ERROR.getDefaultMessage(), data);
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleMissingParam(MissingServletRequestParameterException ex) {
        log.warn("缺少参数: {}", ex.getParameterName(), ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("parameter", ex.getParameterName());
        return build(ErrorCode.MISSING_PARAMETER, ErrorCode.MISSING_PARAMETER.getDefaultMessage(), data);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        log.warn("参数类型不匹配: {}", ex.getName(), ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("parameter", ex.getName());
        data.put("value", ex.getValue());
        return build(ErrorCode.TYPE_MISMATCH, ErrorCode.TYPE_MISMATCH.getDefaultMessage(), data);
    }

    @ExceptionHandler({NoResourceFoundException.class, NoHandlerFoundException.class})
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleNotFound(Exception ex, HttpServletRequest request) {
        log.warn("资源不存在: path={}", request.getRequestURI(), ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("path", request.getRequestURI());
        return build(ErrorCode.NOT_FOUND, ErrorCode.NOT_FOUND.getDefaultMessage(), data);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleMethodNotAllowed(HttpRequestMethodNotSupportedException ex) {
        log.warn("方法不允许: {}", ex.getMethod(), ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("method", ex.getMethod());
        String[] sm = ex.getSupportedMethods();
        data.put("supported", sm == null ? List.of() : Arrays.asList(sm));
        return build(ErrorCode.METHOD_NOT_ALLOWED, ErrorCode.METHOD_NOT_ALLOWED.getDefaultMessage(), data);
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleMediaNotSupported(HttpMediaTypeNotSupportedException ex) {
        log.warn("媒体类型不支持", ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("contentType", String.valueOf(ex.getContentType()));
        return build(ErrorCode.MEDIA_TYPE_NOT_SUPPORTED, ErrorCode.MEDIA_TYPE_NOT_SUPPORTED.getDefaultMessage(), data);
    }

    @ExceptionHandler(HttpMediaTypeNotAcceptableException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleNotAcceptable(HttpMediaTypeNotAcceptableException ex) {
        log.warn("不可接受的 Accept", ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("contentType", mediaTypesToString(ex.getSupportedMediaTypes()));
        return build(ErrorCode.NOT_ACCEPTABLE, ErrorCode.NOT_ACCEPTABLE.getDefaultMessage(), data);
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleDataAccess(DataAccessException ex,
                                                                            HttpServletRequest request) {
        log.error("数据访问异常: path={}", request.getRequestURI(), ex);
        return build(ErrorCode.DATA_ACCESS_ERROR, ErrorCode.DATA_ACCESS_ERROR.getDefaultMessage(), new LinkedHashMap<>());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleAny(Exception ex, HttpServletRequest request) {
        log.error("未处理异常: path={}", request.getRequestURI(), ex);
        boolean dev = isDevProfile();
        Map<String, Object> data = new LinkedHashMap<>();
        if (dev) {
            data.put("debug", Optional.ofNullable(ex.getMessage()).orElse(""));
        }
        return build(ErrorCode.INTERNAL_ERROR, ErrorCode.INTERNAL_ERROR.getDefaultMessage(),
                data.isEmpty() ? new LinkedHashMap<>() : data);
    }

    private boolean isDevProfile() {
        for (String p : environment.getActiveProfiles()) {
            if ("dev".equalsIgnoreCase(p) || "local".equalsIgnoreCase(p)) {
                return true;
            }
        }
        return false;
    }

    private Map<String, Object> detailsBody(BaseApiException ex) {
        if (!ex.hasDetails()) {
            return new LinkedHashMap<>();
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("details", ex.getDetails());
        return data;
    }

    private ResponseEntity<ApiResponse<Map<String, Object>>> build(ErrorCode code, String message, Map<String, Object> data) {
        HttpStatusCode status = code.getHttpStatus();
        return ResponseEntity.status(status).body(ApiResponse.fail(code.getCode(), message, data));
    }

    private String mediaTypesToString(List<MediaType> types) {
        if (types == null || types.isEmpty()) {
            return "";
        }
        return types.stream().map(MediaType::toString).collect(Collectors.joining(","));
    }
}
