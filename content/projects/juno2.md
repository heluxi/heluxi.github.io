---
title: "Bidirectional Malaysian Sign Language HRI System on Juno2"
titleZh: "基于 Juno2 实体服务机器人的双向马来西亚手语人机交互系统"
layout: "project-detail"
description: "Physical service robot project: 5-node bidirectional ROS Noetic sign-to-speech and speech-to-text HRI pipeline on Jupiter Robot Juno2."
status: "Completed · Team Project · Physical Service Robot"
statusZh: "已完成 · 团队项目 · 实体服务机器人"
---

<div class="ac-infobox">
  <div class="l-en">
    <p><strong>Course &amp; Platform.</strong> WQF7010 Robotics and Automation, Universiti Malaya (Apr – Jun 2026) &middot; Jupiter Robot Juno2 (Ubuntu 20.04, ROS Noetic)</p>
    <p><strong>System scope.</strong> 5-node bidirectional ROS package (<code>sign_language</code>) for seven daily Malaysian Sign Language words (<code>AWAK, MAAF, MAKAN, MINUM, SALAH, SAYA, TOLONG</code>)</p>
    <p><strong>My role.</strong> Landmark-sequence data augmentation, 3D CNN model training &amp; TF 2.13 export, on-robot testing and debugging on Juno2, and problem analysis / ROS architecture documentation</p>
  </div>
  <div class="l-zh">
    <p><strong>课程与硬件平台：</strong>马来亚大学 WQF7010 机器人与自动化（2026.04 – 2026.06）&middot; Jupiter Robot Juno2 实体服务机器人（Ubuntu 20.04, ROS Noetic）</p>
    <p><strong>系统范围：</strong>覆盖 7 个日常马来西亚手语高频词（<code>AWAK, MAAF, MAKAN, MINUM, SALAH, SAYA, TOLONG</code>）的 5 节点双向 ROS 交互包（<code>sign_language</code>）</p>
    <p><strong>个人分工：</strong>手部关键点时序数据增强、3D CNN 模型训练与 TF 2.13 跨环境导出、Juno2 实体机器人上机调试与实测，以及报告中的问题分析与 ROS 架构设计</p>
  </div>
</div>

<div class="tldr-box">
  <p class="l-en"><strong>TL;DR.</strong> We deployed a modular 5-node ROS Noetic human-robot interaction package on a physical Juno2 service robot that translates Malaysian Sign Language gestures into spoken Malay audio and transcribes spoken Malay replies back onto the robot's live display.</p>
  <p class="l-zh"><strong>核心摘要（TL;DR）：</strong>我们在实体 Juno2 服务机器人上部署了模块化 5 节点 ROS Noetic 人机交互包，实现“马来西亚手语识别转马来语语音播报”与“现场马来语语音转文字屏显反馈”的双向闭环。</p>
</div>

<div class="l-en">

## 1. Motivation & Problem

Service robots operating in public or healthcare environments rarely support accessible two-way communication with deaf or hard-of-hearing users. Deploying real-time sign recognition on a physical service robot also introduces practical engineering constraints that do not appear in offline benchmarks: continuous camera streams contain hand jitter and transition frames, repeated frame-level predictions cause audio spam without debouncing, and deep-learning model formats must match the legacy Python/TensorFlow environment running under ROS Noetic on Ubuntu 20.04.

## 2. Bidirectional ROS Noetic Architecture

The runtime system is packaged as a single launchable ROS package (`sign_language`, started via `sign_language.launch`) connecting five active nodes across a forward sign-to-speech loop and a reverse speech-to-text loop:

<figure class="ac-figure">
  <img src="/images/juno2-robot.svg" alt="5-node bidirectional ROS Noetic pipeline on Juno2 service robot" width="960" height="540">
  <figcaption><strong>Figure 1.</strong> Five-node bidirectional ROS Noetic architecture deployed on Juno2 (click to enlarge). Forward loop: vision perception to debounced speech output. Reverse loop: microphone transcription overlaid onto the live camera HUD.</figcaption>
</figure>

<div class="table-scroll">
<table>
  <thead>
    <tr>
      <th>ROS Node</th>
      <th>Subscriptions / Inputs</th>
      <th>Publications / Outputs</th>
      <th>Runtime Role</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>/usb_cam</code></td>
      <td>Physical USB RGB camera</td>
      <td><code>/camera/image_raw</code></td>
      <td>Streams live BGR frames from Juno2's onboard camera (remapped from <code>/usb_cam/image_raw</code>).</td>
    </tr>
    <tr>
      <td><code>/msl_detector</code></td>
      <td><code>/camera/image_raw</code>, <code>/msl/voice_text</code></td>
      <td><code>/msl/prediction</code>, <code>/msl/confidence</code>, <code>/msl/image</code></td>
      <td>Runs MediaPipe HandLandmarker (21 points), buffers 10 frames, runs 3D CNN inference, applies 8-frame majority voting, and renders live probability bars + heard speech overlay.</td>
    </tr>
    <tr>
      <td><code>/msl_sound</code></td>
      <td><code>/msl/prediction</code></td>
      <td><code>/msl/spoken_word</code>, sound goals</td>
      <td>Requires 12 consecutive matching frames and a 2.0 s cooldown before playing Malay <code>.wav</code> clips (with Festival TTS fallback).</td>
    </tr>
    <tr>
      <td><code>/soundplay_node</code></td>
      <td>ROS <code>sound_play</code> action goals</td>
      <td>Onboard speaker audio</td>
      <td>Executes audio playback on the robot speaker.</td>
    </tr>
    <tr>
      <td><code>/msl_voice_to_text</code></td>
      <td>System microphone</td>
      <td><code>/msl/voice_text</code>, <code>/msl/voice_event</code></td>
      <td>Transcribes Malay speech (<code>ms-MY</code> via Google Web Speech API, with optional Vosk offline model) and forwards replies for a 4-second live display overlay.</td>
    </tr>
  </tbody>
</table>
</div>

## 3. Perception Model & Augmentation Pipeline (My Core Focus)

Because labeled dynamic video samples for Malaysian Sign Language were limited, I implemented a landmark-based temporal augmentation pipeline and trained a lightweight spatio-temporal 3D CNN designed for real-time CPU/onboard inference:

- **Landmark extraction:** MediaPipe HandLandmarker extracts 21 normalized 2D hand coordinates per frame (`42` features), reducing sensitivity to background clutter and lighting compared to raw RGB pixels.
- **Temporal sequence synthesis:** For each source image, `create_augmented_sequences` generates 8 ten-frame sequences by applying base affine perturbations around the hand centroid (rotation within `&plusmn;12&deg;`, scale `0.92–1.08`, translation `&plusmn;0.04`) plus per-frame micro-variations (`&plusmn;2&deg;` rotation, `&plusmn;1%` scale, `&plusmn;0.015` shift), reshaped to `(10, 21, 2, 1)`.
- **3D CNN architecture:** Three `Conv3D` blocks (`32 &rarr; 64 &rarr; 128`, kernel `(3, 3, 1)`, BatchNorm, `MaxPooling3D`, Dropout `0.3`), followed by `Dense(256)` &rarr; `Dense(128)` &rarr; 7-class Softmax trained with balanced class weights, early stopping, and learning-rate reduction on plateau.
- **Cross-environment deployment export:** Model weights were saved in legacy HDF5 format (`msl_3dcnn.h5`) under TensorFlow 2.13 compatibility constraints so the trained model loads reliably inside the robot's Ubuntu 20.04 / ROS Noetic runtime.

## 4. On-Robot Debugging & Engineering Lessons

Bringing the pipeline from offline notebooks onto the physical Juno2 platform surfaced three practical HRI engineering issues that we resolved during on-robot debugging:

- **Prediction flicker during hand transitions:** Raw frame-by-frame outputs oscillated between classes as users raised or lowered their hands. Combining a confidence threshold (`0.25`) with an 8-frame majority-vote buffer in `/msl_detector` stabilized live predictions.
- **Audio repetition spam:** Even smoothed predictions triggered repeated audio if a user held a gesture. Adding a 12-frame consecutive lock plus a 2.0-second cooldown in `/msl_sound` kept spoken feedback natural.
- **Evaluation integrity note:** Because augmented 10-frame variations were generated from still images prior to splitting in the course notebook, offline test accuracy can overestimate real-world generalization; accordingly, we omit offline accuracy figures here and focus on the end-to-end physical ROS deployment.

## 5. Robot Photos & Demo Media

<div class="ac-note">Physical Juno2 robot photos and live ROS demo recordings from our team testing sessions will be added here in the next media update.</div>

</div>

<div class="l-zh">

## 1. 问题背景与交互动机

在公共服务或医疗辅助场景中，服务机器人普遍缺乏面向听障人士的无障碍双向交互能力。将手语识别从离线脚本迁移到实体服务机器人，还会遇到一系列真实的工程约束：连续相机流中存在手势抖动与过渡帧、逐帧输出若不防抖会造成语音反复播报、且深度学习模型导出格式必须严格兼容 Ubuntu 20.04 / ROS Noetic 机载环境中的 TensorFlow 版本。

## 2. 双向 5 节点 ROS Noetic 系统架构

完整系统封装为可一键启动的 ROS 包（`sign_language`，入口为 `sign_language.launch`），串联 5 个核心节点构成“手语转语音”与“语音转屏显文字”双向闭环：

<figure class="ac-figure">
  <img src="/images/juno2-robot.svg" alt="Juno2 5节点双向 ROS Noetic 交互架构" width="960" height="540">
  <figcaption><strong>图 1.</strong> 部署于 Juno2 实体服务机器人的 5 节点双向 ROS Noetic 架构（点击可放大）。正向链路实现视觉识别到防抖语音播报，反向链路实现麦克风语音识别并叠加显示于实时画面。</figcaption>
</figure>

<div class="table-scroll">
<table>
  <thead>
    <tr>
      <th>ROS 节点</th>
      <th>订阅 / 输入</th>
      <th>发布 / 输出</th>
      <th>运行时职责</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>/usb_cam</code></td>
      <td>机载 USB RGB 相机</td>
      <td><code>/camera/image_raw</code></td>
      <td>发布 Juno2 实时相机图像流（由 <code>/usb_cam/image_raw</code> 重映射）。</td>
    </tr>
    <tr>
      <td><code>/msl_detector</code></td>
      <td><code>/camera/image_raw</code>、<code>/msl/voice_text</code></td>
      <td><code>/msl/prediction</code>、<code>/msl/confidence</code>、<code>/msl/image</code></td>
      <td>提取 MediaPipe 21 个手部关键点，缓存 10 帧序列送入 3D CNN 推理，经 8 帧众数投票平滑并绘制置信度条与语音字幕叠加画面。</td>
    </tr>
    <tr>
      <td><code>/msl_sound</code></td>
      <td><code>/msl/prediction</code></td>
      <td><code>/msl/spoken_word</code>、播报指令</td>
      <td>执行连续 12 帧确认 + 2.0 秒防抖冷却，匹配播放马来语 <code>.wav</code> 音频（缺失时自动回退至 Festival TTS）。</td>
    </tr>
    <tr>
      <td><code>/soundplay_node</code></td>
      <td>ROS <code>sound_play</code> 动作目标</td>
      <td>机器人扬声器输出</td>
      <td>驱动机载扬声器完成语音播报。</td>
    </tr>
    <tr>
      <td><code>/msl_voice_to_text</code></td>
      <td>系统麦克风</td>
      <td><code>/msl/voice_text</code>、<code>/msl/voice_event</code></td>
      <td>识别现场马来语语音（<code>ms-MY</code>，支持切换 Vosk 离线引擎），并将文本回传至实时画面停留显示 4 秒。</td>
    </tr>
  </tbody>
</table>
</div>

## 3. 感知模型与时序数据增强（个人核心负责）

针对马来西亚手语动态视频样本有限的实际约束，我实现了基于关键点的时序数据增强管线，并训练了适配实时部署的轻量级 3D CNN 模型：

- **关键点表征：** 使用 MediaPipe HandLandmarker 提取单帧 21 个归一化 2D 手部关键点，相比原始 RGB 图像更抗背景杂波与光照变化。
- **10 帧时序样本合成：** 针对每张原始手部图像，围绕手部质心施加基础仿射扰动（旋转 `&plusmn;12&deg;`、缩放 `0.92–1.08`、平移 `&plusmn;0.04`）与逐帧微扰（`&plusmn;2&deg;` 旋转、`&plusmn;1%` 缩放、`&plusmn;0.015` 平移），生成 8 组 10 帧序列并重构为 `(10, 21, 2, 1)`。
- **3D CNN 网络与训练：** 三层 `Conv3D` 模块（`32 &rarr; 64 &rarr; 128`，卷积核 `(3, 3, 1)`，配合 BatchNorm、MaxPool3D 与 Dropout `0.3`）接全连接层输出 7 类分类，采用类别平衡权重、早停与自适应学习率衰减。
- **跨环境模型导出：** 针对 Ubuntu 20.04 / ROS Noetic 环境导出 TensorFlow 2.13 兼容的传统 HDF5 模型（`msl_3dcnn.h5`），确保在机载端稳定加载推理。

## 4. 实体机调试与工程经验总结

在将算法从离线训练笔记本迁移至 Juno2 实体机器人的过程中，重点解决了三类现场问题：

- **手势起落过程中的预测闪烁：** 在 `/msl_detector` 中结合 `0.25` 置信度阈值与 8 帧众数投票窗口，显著降低了过渡帧抖动。
- **语音播报防抖：** 在 `/msl_sound` 中设置连续 12 帧一致触发与 2.0 秒冷却机制，避免同一手势保持期间反复播报。
- **严谨评估边界说明：** 由于课程训练脚本在划分数据集前由静态图像生成了时序增强样本，离线测试准确率会高估真实泛化水平，因此本页不引用离线准确率数字，聚焦呈现端到端实体机 ROS 部署与交互闭环。

## 5. 实体机器人照片与演示视频

<div class="ac-note">团队在 Juno2 实体机器人上实测的现场照片与演示视频将在下一轮素材整理后补充上线。</div>

</div>
