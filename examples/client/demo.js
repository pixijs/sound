import { Assets } from 'pixi.js';
import { sound } from '@pixi/sound';

const pads = [...document.querySelectorAll('.pad')];
const loops = pads.filter((pad) => pad.classList.contains('loop'));

Assets.addBundle('demo', pads.map(({ dataset }) => ({
    alias: dataset.sound,
    src: dataset.src,
})));
await Assets.loadBundle('demo');

for (const pad of pads)
{
    const loop = loops.includes(pad);
    const alias = pad.dataset.sound;
    const progress = pad.querySelector('progress');

    pad.disabled = false;
    pad.addEventListener('click', () =>
    {
        if (loop && sound.find(alias).isPlaying)
        {
            sound.stop(alias);

            return;
        }

        const instance = sound.play(alias, { loop, singleInstance: loop });
        const clear = () =>
        {
            progress.value = 0;
            pad.removeAttribute('aria-pressed');
        };

        pad.setAttribute('aria-pressed', 'true');
        instance.on('progress', (value) =>
        {
            progress.value = value;
        });
        instance.on('end', clear);
        instance.on('stop', clear);
    });
}

function onInput(selector, callback)
{
    const field = document.querySelector(selector);

    field.querySelector('input').addEventListener('input', (event) =>
    {
        callback(Number(event.target.value));
        field.querySelector('output').textContent = event.target.value;
    });
}

onInput('#volume', (volume) =>
{
    sound.volumeAll = volume;
});
onInput('#speed', (speed) =>
{
    sound.speedAll = speed;
});

document.querySelector('#stop').addEventListener('click', () => sound.stopAll());
document.querySelector('#paused').addEventListener('click', (event) =>
{
    const paused = sound.togglePauseAll();

    event.currentTarget.textContent = paused ? 'Resume all' : 'Pause all';
    event.currentTarget.setAttribute('aria-pressed', String(paused));
});
document.querySelector('#muted').addEventListener('click', (event) =>
{
    const muted = sound.toggleMuteAll();

    event.currentTarget.textContent = muted ? 'Unmute all' : 'Mute all';
    event.currentTarget.setAttribute('aria-pressed', String(muted));
});
