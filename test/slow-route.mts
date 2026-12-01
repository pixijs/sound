import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type Plugin } from 'vite';

/** Longest a hold lasts if the test never releases it, so a failing test can't hang the server */
const SAFETY = 10000;

interface Hold
{
    release: () => void;
    done: boolean;
    timer: ReturnType<typeof setTimeout> | undefined;
}

/**
 * A Vite plugin for the tests, to prove a sound plays before its download finishes:
 * - `GET /slow/<file>?id=<n>` sends 7/8 of `test/resources/<file>` at once and holds the rest.
 *   The response has no `Content-Length` (Firefox then waits for the whole file before it
 *   can play it through) and no `Accept-Ranges`, and `Access-Control-Allow-Origin` only with `&cors=1`.
 * - `GET /slow-release/<n>` sends the held rest and replies `{"held":true}`, or `{"held":false}`
 *   if it had already been released.
 */
function slowRoute(): Plugin
{
    const holds = new Map<string, Hold>();

    return {
        name: 'slow-route',
        configureServer(server)
        {
            server.middlewares.use((req, res, next) =>
            {
                const url = new URL(req.url!, 'http://localhost');
                const release = url.pathname.match(/^\/slow-release\/(\w+)$/);

                if (release)
                {
                    const hold = holds.get(release[1]);
                    const held = !!hold && !hold.done;

                    if (hold)
                    {
                        hold.release();
                    }
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ held }));

                    return;
                }

                const slow = url.pathname.match(/^\/slow\/([\w.-]+)$/);

                if (!slow)
                {
                    next();

                    return;
                }

                const body = readFileSync(resolve(import.meta.dirname, 'resources', slow[1]));
                const id = url.searchParams.get('id') ?? '';
                const sent = Math.floor(body.length * 7 / 8);

                res.statusCode = 200;
                res.setHeader('Content-Type', 'audio/mpeg');
                if (url.searchParams.get('cors') === '1')
                {
                    res.setHeader('Access-Control-Allow-Origin', '*');
                }
                else
                {
                    res.removeHeader('Access-Control-Allow-Origin');
                }
                res.write(body.subarray(0, sent));

                const hold: Hold = {
                    done: false,
                    timer: undefined,
                    release: () =>
                    {
                        clearTimeout(hold.timer);
                        if (!hold.done)
                        {
                            hold.done = true;
                            if (!res.destroyed)
                            {
                                res.end(body.subarray(sent));
                            }
                        }
                    },
                };

                hold.timer = setTimeout(hold.release, SAFETY);

                // Firefox can close the connection early. It still counts as held until it's released
                res.on('close', () => clearTimeout(hold.timer));
                holds.set(id, hold);
            });
        },
    };
}

export { slowRoute };
