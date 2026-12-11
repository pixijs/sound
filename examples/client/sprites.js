import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { Sound, utils } from '@pixi/sound';

const WIDTH = 1080;
const HEIGHT = 120;
const sprites = {
    'alien death': { start: 1, end: 2 },
    'boss hit': { start: 3, end: 3.5 },
    escape: { start: 4, end: 7.2 },
    meow: { start: 8, end: 8.5 },
    numkey: { start: 9, end: 9.1 },
    ping: { start: 10, end: 11 },
    death: { start: 12, end: 16.2 },
    shot: { start: 17, end: 18 },
    squit: { start: 19, end: 19.3 },
};

const sound = await new Promise((resolve, reject) =>
{
    Sound.from({
        url: 'resources/sprite.mp3',
        sprites,
        singleInstance: true,
        preload: true,
        loaded: (err, loaded) => (err ? reject(err) : resolve(loaded)),
    });
});

const app = new Application();

await app.init({
    canvas: document.querySelector('.waveform'),
    width: WIDTH,
    height: HEIGHT,
    backgroundAlpha: 0,
});

const playhead = new Graphics().rect(-1, 0, 2, HEIGHT).fill(0xffffff);
const regions = new Container();
const waveform = new Sprite(new Texture(utils.render(sound, { width: WIDTH, height: HEIGHT, fill: '#e91e63' })));

playhead.visible = false;
app.stage.addChild(regions, waveform, playhead);

function play(name)
{
    const instance = sound.play(name);

    playhead.visible = true;
    instance.on('progress', (progress) =>
    {
        playhead.x = progress * WIDTH;
    });
    instance.on('end', () =>
    {
        playhead.visible = false;
    });
}

const pads = document.querySelector('.pads');

for (const [name, { start, end }] of Object.entries(sprites))
{
    const pad = document.createElement('button');
    const x = (start / sound.duration) * WIDTH;
    const region = new Graphics()
        .rect(x, 0, ((end - start) / sound.duration) * WIDTH, HEIGHT)
        .fill(0xffffff);

    pad.className = 'pad';
    pad.textContent = name;
    pad.addEventListener('click', () => play(name));
    pads.append(pad);

    region.alpha = 0.12;
    region.eventMode = 'static';
    region.cursor = 'pointer';
    region.on('pointertap', () => play(name));
    regions.addChild(region);
}
