import assert from 'node:assert/strict';
import {openGame} from './browser-harness.mjs';

const game = await openGame('asteroid-clone.html');
const {page} = game;
try {
    await page.click('#start-button', {timeout:3000});
    await page.evaluate(() => cancelAnimationFrame(frameId));
    await page.keyboard.down('ArrowRight');
    assert.equal(await page.evaluate(() => {
        const initial = player.x;
        update(.01);
        return player.x > initial;
    }), true);
    await page.keyboard.up('ArrowRight');

    const result = await page.evaluate(() => {
        function hit(r) {
            bullets.push({x:r.x,y:r.y,vx:0,vy:0});
            update(.001);
        }
        player.x = cx-59;
        player.y = cy;
        update(.005);
        const shielded = running && player.x <= cx-60;
        const reserve = rocks[1];
        hit(player);
        const takeover = player === reserve && rocks.length === 2;
        hit(rocks[1]);
        const last = objective.textContent;
        player.x = cx-15;
        player.y = cy;
        update(.005);
        const advanced = running && level === 2 && score === 600 && rocks.length === 3 &&
            !rocks.includes(reserve) && player === rocks[0] && !bullets.length && shot === 0;
        function interval() {
            cooldown = .001;
            shoot(.001);
            return cooldown;
        }
        const faster = interval() < 1.08;
        hit(rocks[1]);
        hit(rocks[1]);
        const fasterFinal = interval() < .92;
        player.x = cx;
        player.y = cy;
        update(.005);
        const continued = level === 3 && score === 1300 && !bullets.length && rocks.length === 3;
        startGame();
        const restarted = level === 1 && interval() === 1.08 && (bullets.length === 1);
        startGame();
        const clean = rocks.length === 3 && !bullets.length && score === 0;
        hit(player);
        hit(player);
        player.x = cx-15;
        player.y = cy;
        hit(player);
        const lost = !running && rocks.length === 0 && overlayTitle.textContent === 'GAME OVER';
        startGame();
        for (let i=0; running && i<3600; i++) update(1/60);
        return {shielded,takeover,last,advanced,faster,fasterFinal,continued,clean,restarted,lost, idleDefeat:!running && !rocks.length};
    });
    assert.deepEqual(result, {shielded:true,takeover:true,last:'RAM THE TRIANGLE',advanced:true,
        faster:true,fasterFinal:true,continued:true,clean:true,
        restarted:true,lost:true,idleDefeat:true});
    // Circle the ship using real steering until it shoots both drifting rocks.
    assert.equal(await page.evaluate(() => {
        startGame();
        const original = player;
        for (let i=0; running && rocks.length>1 && i<1200; i++) {
            const a = Math.PI + i/60;
            drag = {x:cx+180*Math.cos(a), y:cy+180*Math.sin(a)};
            update(1/60);
        }
        return running && player === original && rocks.length === 1 && score === 200;
    }), true);
    assert.deepEqual(game.errors, []);
    console.log('Cosmic Assault passed');
} finally {
    await game.close();
}
