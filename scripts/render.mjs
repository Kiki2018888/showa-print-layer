// 逐帧渲染成 MP4（H.264 / yuv420p / 24fps），自动混入 film.js 登记的音效；可选配音。
//   node scripts/render.mjs --html film.html --out film.mp4 [--voice voice.wav] [--mute] [--overwrite]
//   node scripts/render.mjs --html film.html --out stills/ --times 0.5,3.2   （只截帧）
import { spawn, execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { access, copyFile, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { mixToWav } from './lib/audio.mjs';
import { openPlayer } from './lib/player.mjs';

const { values } = parseArgs({ options: {
  html: { type: 'string' }, out: { type: 'string' }, voice: { type: 'string' }, mute: { type: 'boolean' },
  fps: { type: 'string', default: '24' }, chrome: { type: 'string' }, playwright: { type: 'string' },
  ffmpeg: { type: 'string' }, ffprobe: { type: 'string' }, times: { type: 'string' }, overwrite: { type: 'boolean' },
} });
if (!values.html || !values.out) { console.error('用法  node scripts/render.mjs --html film.html --out film.mp4 [--voice voice.wav]'); process.exit(2); }
if (!['24', '30'].includes(values.fps)) throw new Error('帧率应为 24（默认）或 30');
const fps = Number(values.fps), out = resolve(values.out), html = resolve(values.html);
const exists = p => access(p).then(() => true, () => false);
const stills = values.times !== undefined;
if (!stills && !out.toLowerCase().endsWith('.mp4')) throw new Error('视频输出路径应以 .mp4 结尾');
if (!stills && !values.overwrite && await exists(out)) throw new Error('输出已存在 ' + out + '（要覆盖加 --overwrite）');
if (values.voice && !await exists(resolve(values.voice))) throw new Error('找不到配音文件 ' + values.voice);
const run = promisify(execFile), ffmpeg = values.ffmpeg || 'ffmpeg';
let viewport;

async function verify(path, frames, withAudio) {
  const sib = resolve(dirname(ffmpeg), process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe');
  const ffprobe = values.ffprobe || (values.ffmpeg && await exists(sib) ? sib : 'ffprobe');
  const { stdout } = await run(ffprobe, ['-v', 'error', '-show_streams', '-of', 'json', path], { windowsHide: true });
  const streams = JSON.parse(stdout).streams, v = streams.find(s => s.codec_type === 'video'), a = streams.filter(s => s.codec_type === 'audio');
  if (!v || v.codec_name !== 'h264' || v.pix_fmt !== 'yuv420p' || v.width !== viewport.width || v.height !== viewport.height || v.avg_frame_rate !== fps + '/1' || Number(v.nb_frames) !== frames || a.length !== (withAudio ? 1 : 0))
    throw new Error('输出视频规格与任务不一致 ' + JSON.stringify(streams));
}

async function video(frameAt, duration, cues) {
  await mkdir(dirname(out), { recursive: true });
  const staging = out + '.' + randomUUID() + '.partial.mp4';
  const enc = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'fast',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,setsar=1', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', staging],
  { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
  let failure; enc.on('error', e => { failure = e; }); enc.stdin.on('error', e => { failure ??= e; });
  const done = new Promise(r => enc.once('close', r));
  let withAudio = false;
  try {
    const count = Math.ceil(duration * fps - 1e-8);
    for (let n = 0; n < count; n++) {
      if (failure) throw failure;
      const png = await frameAt(n / fps);
      await new Promise((ok, no) => enc.stdin.write(png, e => e ? no(e) : ok()));
      if ((n + 1) % (5 * fps) === 0 || n + 1 === count) console.log(`${n + 1}/${count} 帧`);
    }
    enc.stdin.end();
    if (await done !== 0 || failure) throw failure || new Error('FFmpeg 编码失败');
    if (!values.mute && (cues.length || values.voice)) {
      const wav = staging + '.wav', muxed = staging + '.mux.mp4';
      await mixToWav(cues, duration, wav, { bedGain: values.voice ? .55 : 1 });
      const args = ['-v', 'error', '-y', '-i', staging, '-i', wav];
      if (values.voice) args.push('-i', resolve(values.voice), '-filter_complex', '[2:a]aresample=44100,aformat=channel_layouts=mono,volume=1.0[v];[1:a][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]', '-map', '0:v', '-map', '[a]');
      else args.push('-map', '0:v', '-map', '1:a');
      args.push('-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(count / fps), '-movflags', '+faststart', muxed);
      await run(ffmpeg, args, { windowsHide: true });
      await rename(muxed, staging); await rm(wav, { force: true });
      withAudio = true;
      console.log(`已混入 ${cues.length} 个音效${values.voice ? ' + 配音' : ''}`);
    }
    await verify(staging, count, withAudio);
    if (values.overwrite) await rename(staging, out); else await copyFile(staging, out, constants.COPYFILE_EXCL);
    console.log(out);
  } finally {
    if (enc.exitCode === null) enc.kill();
    await done; await rm(staging, { force: true });
  }
}

const player = await openPlayer(html, { fps, chrome: values.chrome, playwright: values.playwright });
try {
  const { info, page } = player;
  viewport = { width: info.size.width, height: info.size.height };
  const frameAt = t => player.screenshot(t);
  const cues = await page.evaluate(() => window.__cues || []);
  if (stills) {
    const times = values.times.split(',').map(Number);
    if (times.some(t => !Number.isFinite(t) || t < 0 || t > info.duration)) throw new Error('截帧时间应在 0 至 ' + info.duration + ' 秒之间');
    await mkdir(out, { recursive: true });
    for (const [i, t] of times.entries()) { const name = `${String(i + 1).padStart(2, '0')}_${t.toFixed(3)}s.png`; await writeFile(join(out, name), await frameAt(t), { flag: values.overwrite ? 'w' : 'wx' }); console.log(name); }
  } else await video(frameAt, info.duration, cues);
} finally { await player.close(); }
