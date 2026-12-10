import { Application, Assets, Graphics } from 'pixi.js';
import { sound } from '@pixi/sound';

const BARS = 64;
const pads = document.querySelectorAll('.pad');

sound.add('loop', { url: 'examples/resources/loops/loop1.mp3', loop: true, volume: 0.6 });

for (const pad of pads)
{
    const alias = pad.dataset.sound;

    if (alias !== 'loop')
    {
        Assets.add({ alias, src: `examples/resources/${alias}.mp3` });
    }
    pad.addEventListener('click', async () =>
    {
        if (alias !== 'loop')
        {
            await Assets.load(alias);
            sound.play(alias);

            return;
        }

        const playing = pad.getAttribute('aria-pressed') === 'true';

        pad.setAttribute('aria-pressed', String(!playing));
        if (playing)
        {
            sound.stop('loop');
        }
        else
        {
            sound.play('loop');
        }
    });
}

const { analyser } = sound.context;
const visual = document.querySelector('.visual');
const app = new Application();

await app.init({
    resizeTo: visual,
    backgroundAlpha: 0,
    antialias: true,
    autoDensity: true,
    resolution: devicePixelRatio,
});
visual.append(app.canvas);

const bars = app.stage.addChild(new Graphics());
const levels = new Uint8Array(analyser?.frequencyBinCount ?? 0);

app.ticker.add(() =>
{
    const { width, height } = app.screen;
    const step = width / BARS;

    analyser?.getByteFrequencyData(levels);
    bars.clear();
    for (let i = 0; i < BARS; i++)
    {
        const distance = Math.abs(i + 0.5 - (BARS / 2)) / (BARS / 2);
        const level = (levels[Math.floor(distance * distance * levels.length * 0.6)] ?? 0) / 255;
        const barHeight = Math.max(4, level * height);

        bars.roundRect((i * step) + (step * 0.2), (height - barHeight) / 2, step * 0.6, barHeight, step * 0.3);
    }
    bars.fill(0xe91e63);
});
