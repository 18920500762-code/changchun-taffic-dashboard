# 长春实时路况监测平台

一个本地运行的长春实时路况网页：

- 左上：长春道路拥堵情况、速度、方向、搜索和状态筛选
- 左下：长春各区县天气、湿度、风力和路面潮湿/湿滑推算
- 右侧：地图路况，畅通绿色、缓行黄色、拥堵红色
- 自动刷新：道路数据默认 60 秒刷新，地图交通图层默认 180 秒刷新

## 运行

```powershell
npm.cmd install
npm.cmd run dev
```

打开 `http://127.0.0.1:5173`。

## 分享给别人访问

`127.0.0.1` 只能在自己电脑访问，不能直接发给别人。可以按需求选择下面两种方式。

### 临时分享给同一 Wi-Fi 下的设备

```powershell
npm.cmd run dev:host
```

然后在 PowerShell 中运行：

```powershell
ipconfig
```

找到当前网络的 `IPv4 地址`，让同一 Wi-Fi 下的设备访问：

```text
http://你的IPv4地址:5173
```

如果打不开，通常是 Windows 防火墙拦截了 Node.js 或 Vite，需要允许当前网络访问。

### 部署成公网链接

项目已经支持生产部署：构建后的前端页面会由 Express 后端一起托管。

部署平台可以使用：

```powershell
npm.cmd install
npm.cmd run build
npm.cmd start
```

常见平台参数：

- Build Command：`npm install && npm run build`
- Start Command：`npm start`
- Node 版本：18 或更高
- 环境变量：按需配置 `VITE_AMAP_JS_KEY`、`VITE_AMAP_SECURITY_CODE`、`AMAP_WEB_SERVICE_KEY`

部署成功后，平台会给一个 `https://...` 的公开网址，这个网址就可以直接分享。

## 高德 Key 配置

复制 `.env.example` 为 `.env`，然后填写：

```env
VITE_AMAP_JS_KEY=你的高德 JS API Key
VITE_AMAP_SECURITY_CODE=你的高德 JS API 安全密钥
AMAP_WEB_SERVICE_KEY=你的高德 Web 服务 Key
```

没有 Key 时，系统会自动使用模拟数据和示意地图，页面功能仍可完整演示。

如果 `/api/traffic` 或 `/api/weather` 返回 `USERKEY_PLAT_NOMATCH (10009)`，说明当前 Key 的平台类型不能调用高德 Web 服务。此时右侧 JS 地图仍可使用，但左侧道路列表和天气会回退模拟数据；需要在高德控制台新建或启用“Web服务”类型 Key，并填入 `AMAP_WEB_SERVICE_KEY`。

## 数据说明

`AMAP_WEB_SERVICE_KEY` 用于本地 Express 代理调用高德 Web 服务，避免把 Web 服务 Key 写进前端代码。`VITE_AMAP_JS_KEY` 会用于浏览器端加载高德地图，建议在高德控制台限制可用域名。

当前真实路况查询默认覆盖长春主城区矩形网格；如果需要更精确的“所有道路”，可以在 `server/index.js` 中扩展 `trafficRectangles` 或改为指定道路/区域接口。
