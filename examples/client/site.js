import { Assets } from 'pixi.js';
import { Sound, sound } from '@pixi/sound';

const consoles = globalThis.exampleConsoles = [];

// removeAll() misses sounds made with Sound.from()
const sounds = [];
const { from } = Sound;

function reset()
{
    sound.removeAll();
    for (const made of sounds.splice(0))
    {
        if (made.media)
        {
            made.destroy();
        }
    }
    sound.resumeAll();
    sound.unmuteAll();
    sound.volumeAll = 1;
    sound.speedAll = 1;
    sound.filtersAll = [];
    sound.disableAutoPause = false;
    Assets.reset();
}

async function run(code, index)
{
    const source = `const console = globalThis.exampleConsoles[${index}];\n${code}`;
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));

    reset();
    Sound.from = (source) =>
    {
        const made = from.call(Sound, source);

        sounds.push(made);

        return made;
    };
    consoles[index].clear();
    try
    {
        await import(url);
    }
    catch (err)
    {
        consoles[index].error(err);
    }
    URL.revokeObjectURL(url);
}

function createButton(label, className, onClick)
{
    const button = document.createElement('button');

    button.type = 'button';
    button.className = `button ${className}`;
    button.textContent = label;
    button.addEventListener('click', onClick);

    return button;
}

function createConsole(output)
{
    const write = (...args) =>
    {
        output.append(`${args.join(' ')}\n`);
        output.scrollTop = output.scrollHeight;
    };

    return { ...console, log: write, warn: write, error: write, clear: () => output.replaceChildren() };
}

function setup(block)
{
    const runs = 'run' in block.dataset;
    const pre = block.querySelector('pre');
    const code = pre.textContent.trim();
    let getCode = () => code;

    pre.firstElementChild.textContent = code;
    if (window.CodeMirror && block.dataset.lang !== 'text')
    {
        const editor = CodeMirror((element) => pre.replaceWith(element), {
            value: code,
            mode: 'javascript',
            theme: 'pixi',
            lineWrapping: true,
            readOnly: runs ? false : 'nocursor',
            extraKeys: { Tab: false, 'Shift-Tab': false },
        });

        editor.getInputField().setAttribute('aria-label', 'Code');
        getCode = () => editor.getValue();
    }
    if (!runs)
    {
        return;
    }

    const bar = document.createElement('div');
    const label = document.createElement('span');
    const buttons = document.createElement('div');
    const output = document.createElement('pre');
    const index = consoles.push(createConsole(output)) - 1;

    bar.className = 'code-bar';
    buttons.className = 'buttons';
    label.textContent = 'Edit and run';
    output.className = 'code-output';
    buttons.append(
        createButton('Stop', '', reset),
        createButton('Run', 'primary', () => run(getCode(), index)),
    );
    bar.append(label, buttons);
    block.prepend(bar);
    block.append(output);
}

document.querySelectorAll('.code').forEach(setup);
