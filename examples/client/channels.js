import { Ticker } from 'pixi.js';
import { filters, sound } from '@pixi/sound';

sound.add('music', { url: 'resources/musical.mp3', loop: true, singleInstance: true, channel: 'music' });
sound.add({ bird: 'resources/bird.mp3', car: 'resources/car.mp3' }, { channel: 'sfx' });

for (const panel of document.querySelectorAll('[data-channel]'))
{
    const channel = sound.channel(panel.dataset.channel);
    const status = panel.querySelector('.status');
    const volume = panel.querySelector('.field');

    for (const button of panel.querySelectorAll('[data-sound]'))
    {
        button.addEventListener('click', () => sound.play(button.dataset.sound));
    }
    panel.querySelector('.stop').addEventListener('click', () => channel.stop());
    volume.querySelector('input').addEventListener('input', (event) =>
    {
        channel.volume = Number(event.target.value);
        volume.querySelector('output').textContent = event.target.value;
    });
    panel.querySelector('.muted').addEventListener('change', (event) =>
    {
        channel.muted = event.target.checked;
    });
    panel.querySelector('.paused').addEventListener('change', (event) =>
    {
        channel.paused = event.target.checked;
    });
    panel.querySelector('.filter').addEventListener('change', (event) =>
    {
        channel.filters = event.target.checked ? [new filters.TelephoneFilter()] : [];
    });
    Ticker.shared.add(() =>
    {
        status.textContent = channel.isPlaying ? 'playing' : 'stopped';
        status.classList.toggle('on', channel.isPlaying);
    });
}
Ticker.shared.start();
