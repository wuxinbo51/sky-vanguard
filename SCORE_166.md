# V0.16.6 《逐光之翼》

云城上空的出击主题由 A、D、E、升 F 四个音引出。大厅用明亮的钢琴、泛音和长弦，出击用圆号、短弓和行进鼓，第二段加高音弦乐与切分重拍。王牌转为 B 小调低铜管，破防后加强弓弦节奏。金色结算再现四音上行，银灰结算用下降的钢琴收尾。

| 音轨 | 触发场景 | 时长 |
| --- | --- | ---: |
| hangar | 首次点击解锁音频后的大厅、选关与组队 | 40 秒 |
| flight | 单人、双机或联机出击，按关卡从不同乐句开始 | 60 秒 |
| summit | 前五关终阶觉醒，或击落数达到本关一半 | 60 秒 |
| ace | 敌方首领实际入场 | 30 秒 |
| storm | 首领第二阶段 | 30 秒 |
| gold | 金翼胜利 | 2.1 秒 |
| silver | 银翼失败 | 2.2 秒 |

普通战斗从原先 29 秒的单曲循环改为两段，每段 32 小节、128 BPM。按战况切换，所以具体停留时间由玩家决定。战斗段落在下一拍附近淡入，基地告警时临时让出音量。保留原来的射击、格挡和击落音效。开启音乐时用短乐句替代旧结算提示音，关闭音乐仍可听提示音。未修改关卡、分数、进度、触控布局和网络协议。

## 播放与操作

- 初始音乐和音效均打开。未操作页面前只预取压缩数据。游戏沿用浏览器的声音输出，不探测耳机，也不改变系统音量。支持 Audio Session 的 iPhone 默认请求 ambient。系统媒体音量为零时调高音量即可恢复。系统静音开关和媒体音量相互独立，网页无法可靠截获实体按键。
- 支持的 iPhone、iPad 可在设置主动开启“静音时也播放”，只在本次页面有效。此时请求 playback，可能暂停其他播放器。没有相应接口时保持浏览器行为。手动关闭游戏声音或音乐后需在游戏内重新开启。
- 屏幕隐藏时停止音乐，单人及 AI 模式沿用自动暂停，真人联机继续同步。回到前台按当前战况恢复，延迟到达的音轨不会穿过静音或暂停。最多保留两个长曲解码缓存及两个短结算音。网络慢或无法解码时，先合成本地主题，再接入立体声录音。备用伴奏保留主题动机，编配较简。
- 记录区分本地和立体声启动、段落切换与加载失败。记录能够反映播放逻辑，无法确认耳机是否佩戴或扬声器实际音量。

## 制作和复测

使用 Python、NumPy、SciPy 和 FFmpeg 的 libmp3lame。运行 `python tools/sky166/score.py` 重建全部音轨，或追加曲名只渲染单曲。乐谱和虚拟乐器均在该目录中，未使用外部音乐或采样包。成品为 32 kHz 立体声 MP3，合计约 3.6 MB。

在仓库根目录运行以下命令，需安装 Node、@napi-rs/canvas 和 FFmpeg。

```sh
node tests/viewport147.cjs
for entry in campaign.html mobile-offline/index.html
do
  for suite in score166 combat149 chapter150 sight163 signals164 salute165
  do
    node "tests/$suite.cjs" "$entry" || exit 1
  done
done
```

已用 FFmpeg 检查七段音频的双声道、时长、响度和峰值。调整了后半程重复的乐句，弱网备用声部增加短暂等待，避免快速解码时出现两次起音。两个入口的模拟复测覆盖音量开关、连续开火、基地警报、暂停与中断、音轨延迟到达、失败重试、换段、胜负与主副机重复快照。单独覆盖移动布局和战斗回归。脚本模拟 Web Audio 时钟和会话接口，不能代替 iPhone 真机、蓝牙路由、扬声器听感或真实双人联机测试。

## 参考与取舍

- [任天堂音响访谈](https://www.nintendo.com/en-gb/Iwata-Asks/Iwata-Asks-The-Legend-of-Zelda-Ocarina-of-Time-3D/Vol-1-Sound/2-Koji-Kondo-Upends-the-Tea-Table/2-Koji-Kondo-Upends-the-Tea-Table-231296.html)讨论了如何用乐句平滑过渡到战斗。本作敌机密集，按觉醒和首领阶段换段，避免每次敌机接近就打断旋律。
- [Apple 音量按钮](https://support.apple.com/zh-cn/guide/iphone/iphb71f9b54d/ios)与[静音模式](https://support.apple.com/zh-cn/guide/iphone/iph81c7fd7d1/ios)说明两种控制的差别。[MDN 音频会话](https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type)说明 ambient、playback 的用途和兼容性。[WebKit 反馈](https://bugs.webkit.org/show_bug.cgi?id=237322)记录了网页游戏在静音开关下听不到声音的体验。默认请求 ambient，把媒体播放方式留作玩家明确选择。
- [MDN 音频上下文状态](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state)说明 iOS 中断与恢复。保持首次用户操作解锁、回到前台检查和下一次点击重试，避免后台继续放音乐。
