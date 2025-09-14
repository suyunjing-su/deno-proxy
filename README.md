# Deno Proxy with gRPC Streaming Support

这个代理服务器现在支持以下功能：

## 功能特性

### 1. WebSocket代理 (原有功能)
- 代理WebSocket连接到目标服务器
- 支持双向消息传输
- 自动处理连接升级

### 2. gRPC流式传输支持 (新增功能)
- 检测gRPC请求 (Content-Type: application/grpc)
- 支持gRPC流式传输 (HTTP/2)
- 保持gRPC相关的headers
- 支持以下gRPC类型：
  - application/grpc
  - application/grpc+proto
  - application/grpc-web

### 3. 普通HTTP请求代理
- 处理非WebSocket和非gRPC的HTTP请求
- 简单的请求转发

## 代码结构

```typescript
// 检测函数
- isGrpcRequest(): 检查是否为gRPC请求
- isGrpcStreamingRequest(): 检查是否为gRPC流式请求

// 处理函数
- handleGrpcStreaming(): 处理gRPC流式传输
- handleWebSocket(): 处理WebSocket连接
- handler(): 主要的请求处理函数
```

## 使用方法

### 在Deno Deploy上部署
1. 将代码上传到Deno Deploy
2. 设置环境变量或修改 `targetWSHost` 为你的目标服务器

### 本地测试
```bash
deno run --allow-net deno.ts
```

## gRPC流式传输的工作原理

1. **请求检测**: 通过Content-Type和其他headers检测gRPC请求
2. **Header转发**: 转发所有请求和响应headers，确保完整的协议兼容性
3. **流式代理**: 将请求体和响应体作为流进行转发
4. **错误处理**: 提供适当的错误处理和日志记录

## 支持的gRPC特性

- ✅ 单向流 (Client streaming)
- ✅ 单向流 (Server streaming)  
- ✅ 双向流 (Bidirectional streaming)
- ✅ gRPC-Web支持
- ✅ 自定义headers传递
- ✅ 错误状态代码传递

## 注意事项

1. **HTTP/2支持**: gRPC需要HTTP/2协议，确保目标服务器支持HTTP/2
2. **TLS**: 生产环境中建议使用HTTPS/TLS
3. **超时处理**: 可以根据需要添加超时处理
4. **监控**: 建议添加更详细的监控和指标收集

## 测试建议

### 测试WebSocket功能
```javascript
const ws = new WebSocket('wss://your-proxy-domain');
ws.onopen = () => console.log('WebSocket connected');
ws.onmessage = (event) => console.log('Received:', event.data);
```

### 测试gRPC功能
使用gRPC客户端连接到代理服务器，确保：
- Content-Type设置为 `application/grpc`
- 包含必要的gRPC headers
- 使用HTTP/2协议
