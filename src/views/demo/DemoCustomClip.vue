<template>
  <section class="page">
    <h2>2.6 自定义素材</h2>
    <p class="page-desc">实现自定义 IClip：倒计时画面。</p>
    <div class="panel">
      <CombinatorRunner :resource-list="[]" :start-fn="start" />
    </div>
  </section>
</template>

<script setup>
import { Combinator, OffscreenSprite } from '@webav/av-cliper';
import CombinatorRunner from '../../components/demo/CombinatorRunner.vue';

const WIDTH = 1280;
const HEIGHT = 720;

class CountdownClip {
  #cvs;
  #ctx;
  #duration;

  constructor(duration) {
    this.#duration = duration;
    this.#cvs = document.createElement('canvas');
    this.#cvs.width = WIDTH;
    this.#cvs.height = HEIGHT;
    this.#ctx = this.#cvs.getContext('2d');
    this.#ctx.font = '100px sans-serif';
    this.ready = Promise.resolve({
      width: WIDTH,
      height: HEIGHT,
      duration: duration * 1e6,
    });
  }

  get meta() {
    return {
      width: this.#cvs.width,
      height: this.#cvs.height,
      duration: this.#duration * 1e6,
    };
  }

  async tick(time) {
    if (time > this.#duration * 1e6) {
      return { state: 'done' };
    }

    this.#ctx.fillStyle = '#333';
    this.#ctx.fillRect(0, 0, this.#cvs.width, this.#cvs.height);
    this.#ctx.fillStyle = '#fff';
    this.#ctx.fillText(String(Math.round((this.#duration * 1e6 - time) / 1000) / 1000), this.#cvs.width / 2 - 100, this.#cvs.height / 2);

    return {
      state: 'success',
      video: new VideoFrame(this.#cvs, { timestamp: time }),
    };
  }

  async clone() {
    return new CountdownClip(this.#duration);
  }

  destroy() {
    this.#cvs.remove();
  }
}

async function start() {
  const com = new Combinator({ width: WIDTH, height: HEIGHT });
  const spr = new OffscreenSprite(new CountdownClip(5));
  await com.addSprite(spr, { main: true });
  return com;
}
</script>

