const $$ = document.querySelectorAll.bind(document);

PIXI.sound.add('music', { url: 'resources/musical.mp3', loop: true, singleInstance: true, channel: 'music' });
PIXI.sound.add({ bird: 'resources/bird.mp3', car: 'resources/car.mp3' }, { channel: 'sfx' });

const panels = $$('[data-channel]');

for (let i = 0; i < panels.length; i++)
{
    const panel = panels[i];
    const channel = PIXI.sound.channel(panel.getAttribute('data-channel'));
    const status = panel.querySelector('.status');
    const plays = panel.querySelectorAll('[data-sound]');

    for (let j = 0; j < plays.length; j++)
    {
        plays[j].addEventListener('click', function ()
        {
            PIXI.sound.play(this.getAttribute('data-sound'));
        });
    }
    panel.querySelector('.stop').addEventListener('click', function ()
    {
        channel.stop();
    });
    panel.querySelector('.volume').addEventListener('input', function ()
    {
        channel.volume = parseFloat(this.value);
    });
    panel.querySelector('.muted').addEventListener('change', function ()
    {
        channel.muted = this.checked;
    });
    panel.querySelector('.paused').addEventListener('change', function ()
    {
        channel.paused = this.checked;
    });
    panel.querySelector('.filter').addEventListener('change', function ()
    {
        channel.filters = this.checked ? [new PIXI.sound.filters.TelephoneFilter()] : [];
    });
    PIXI.Ticker.shared.add(function ()
    {
        status.textContent = channel.isPlaying ? 'playing' : 'stopped';
    });
}

hljs.initHighlightingOnLoad();
