import { filters, sound } from '@pixi/sound';

const GAIN = { min: -40, max: 40, step: 1, value: 0 };

const list = [
    { name: 'TelephoneFilter', params: [] },
    { name: 'DistortionFilter', params: [{ prop: 'amount', label: 'Amount', min: 0, max: 1, step: 0.01, value: 0.5 }] },
    { name: 'StereoFilter', params: [{ prop: 'pan', label: 'Pan', min: -1, max: 1, step: 0.1, value: -1 }] },
    { name: 'MonoFilter', params: [] },
    {
        name: 'ReverbFilter',
        params: [
            { prop: 'seconds', label: 'Seconds', min: 1, max: 10, step: 1, value: 3 },
            { prop: 'decay', label: 'Decay', min: 0, max: 10, step: 0.5, value: 2 },
        ],
    },
    {
        name: 'EqualizerFilter',
        params: [
            { prop: 'f32', label: '32 Hz', ...GAIN },
            { prop: 'f64', label: '64 Hz', ...GAIN },
            { prop: 'f125', label: '125 Hz', ...GAIN },
            { prop: 'f250', label: '250 Hz', ...GAIN },
            { prop: 'f500', label: '500 Hz', ...GAIN },
            { prop: 'f1k', label: '1 kHz', ...GAIN },
            { prop: 'f2k', label: '2 kHz', ...GAIN },
            { prop: 'f4k', label: '4 kHz', ...GAIN },
            { prop: 'f8k', label: '8 kHz', ...GAIN },
            { prop: 'f16k', label: '16 kHz', ...GAIN },
        ],
    },
];

const element = document.querySelector('.filters');
const output = document.querySelector('#output');

const music = sound.add('music', { url: 'resources/musical.mp3', loop: true, singleInstance: true, preload: true });

function refresh()
{
    const enabled = list.filter((item) => item.enabled);
    const code = enabled.map(({ name, params }) =>
        `    new filters.${name}(${params.map(({ value }) => value).join(', ')}),`);

    music.filters = enabled.map(({ filter }) => filter);
    output.textContent = [
        `import { ${enabled.length ? 'filters, ' : ''}sound } from '@pixi/sound';`,
        '',
        `const music = sound.add('music', { url: 'resources/musical.mp3', loop: true });`,
        '',
        ...(code.length ? ['music.filters = [', ...code, '];'] : []),
        'music.play();',
    ].join('\n');
}

function createSlider(item, param)
{
    const label = document.createElement('label');
    const input = document.createElement('input');
    const value = document.createElement('output');

    label.className = 'field';
    Object.assign(input, { type: 'range', min: param.min, max: param.max, step: param.step });
    input.value = param.value;
    value.textContent = param.value;
    label.append(param.label, input, value);

    input.addEventListener('input', () =>
    {
        value.textContent = input.value;
    });
    // Building a reverb is slow
    input.addEventListener('change', () =>
    {
        param.value = Number(input.value);
        item.filter[param.prop] = param.value;
        refresh();
    });

    return label;
}

for (const item of list)
{
    const row = document.createElement('li');
    const head = document.createElement('div');
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    const up = document.createElement('button');

    item.filter = new filters[item.name](...item.params.map(({ value }) => value));
    row.className = 'panel';
    head.className = 'filter-head';
    checkbox.type = 'checkbox';
    label.append(checkbox, item.name);
    up.className = 'button';
    up.textContent = 'Move up';
    up.setAttribute('aria-label', `Move ${item.name} up`);
    head.append(label, up);
    row.append(head);

    if (item.params.length)
    {
        const params = document.createElement('div');

        params.className = 'filter-params';
        params.append(...item.params.map((param) => createSlider(item, param)));
        row.append(params);
    }
    element.append(row);

    checkbox.addEventListener('change', () =>
    {
        item.enabled = checkbox.checked;
        refresh();
    });
    up.addEventListener('click', () =>
    {
        const index = list.indexOf(item);

        if (index > 0)
        {
            list.splice(index - 1, 0, ...list.splice(index, 1));
            row.previousElementSibling.before(row);
            up.focus();
            refresh();
        }
    });
}

document.querySelector('#play').addEventListener('click', () => music.play());
document.querySelector('#stop').addEventListener('click', () => music.stop());
refresh();
