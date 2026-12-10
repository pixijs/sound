import { filters, sound } from '../src';

describe('ReverbFilter', () =>
{
    afterEach(() =>
    {
        sound.useLegacy = false;
    });

    it.each([
        ['seconds', 1],
        ['decay', 5],
        ['reverse', true],
    ])('should apply a change to %s without assigning the filters again', (name, value) =>
    {
        const reverb = new filters.ReverbFilter(2);
        const convolver = reverb.destination as ConvolverNode;
        const { buffer } = convolver;

        (reverb as any)[name] = value;

        expect((reverb as any)[name]).toBe(value);
        expect(reverb.destination).toBe(convolver);
        expect(reverb.source).toBe(convolver);
        expect(convolver.buffer).not.toBe(buffer);
        expect(convolver.buffer!.duration).toBe(reverb.seconds);
    });

    it('should change without WebAudio', () =>
    {
        sound.useLegacy = true;
        const reverb = new filters.ReverbFilter();

        expect(() => { reverb.seconds = 1; }).not.toThrow();
        expect(reverb.seconds).toBe(1);
    });
});
