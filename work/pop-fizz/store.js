// Page-local version of the original Pop Fizz data, cart and sticker physics.
import {n as prefersReducedMotion} from "/_astro/smooth.B0eS_aSI.js";
import {t as gsap} from "/_astro/gsap.DRoLVGD_.js";
import {initSprings} from "/_astro/springs.CtRgTtJz.js";
import {packTwelve} from "./parcel.js";

export const flavours = [
    {
        id: 'cherry',
        name: 'Cherry Riot',
        note: 'Dark cherry, squeeze of lime',
        body: '#EE7393',
        tint: '#FADCE3'
    },
    {
        id: 'yuzu',
        name: 'Yuzu Zing',
        note: 'Sharp yuzu, white peach',
        body: '#F2CF5B',
        tint: '#FAF0C8'
    },
    {
        id: 'lime',
        name: 'Lime Rave',
        note: 'Lime, mint, a pinch of salt',
        body: '#9BD06C',
        tint: '#DFF1CF'
    },
    {
        id: 'orange',
        name: 'Blood Orange Bop',
        note: 'Blood orange, pink grapefruit',
        body: '#F39A62',
        tint: '#FCE0CD'
    },
    {
        id: 'grape',
        name: 'Grape Static',
        note: 'Concord grape, blackcurrant',
        body: '#A991DE',
        tint: '#E8E0F7'
    },
    {
        id: 'berry',
        name: 'Ice Berry',
        note: 'Raspberry, blueberry, cold',
        body: '#7FC3E3',
        tint: '#D8EEF8'
    }
];
export const packs = [
    {
        size: 4,
        price: 9
    },
    {
        size: 12,
        price: 24
    },
    {
        size: 24,
        price: 44
    }
];
export const FREE_SHIPPING = 35;
export const MIX_SIZE = 12;
export const MIX_PRICE = 24;
export const money = (n)=>`$${n.toFixed(2).replace(/\.00$/, '')}`;
const lines = new Map();
const SHIPPING = 5;
const $ = (s, r = document)=>r.querySelector(s);
const $$ = (s, r = document)=>Array.from(r.querySelectorAll(s));
export function initShop() {
    const reduce = prefersReducedMotion();
    const live = $('[data-announce]');
    const say = (msg)=>{
        live.textContent = '';
        requestAnimationFrame(()=>live.textContent = msg);
    };
    const canImgs = JSON.parse($('[data-can-imgs]')?.getAttribute('data-can-imgs') || '{}');
    let pack = 12;
    const priceOf = (size)=>packs.find((p)=>p.size === size).price;
    function setPack(size) {
        pack = size;
        $$('[data-price]').forEach((el)=>el.textContent = money(priceOf(size)));
        $$('[data-per]').forEach((el)=>el.textContent = `${size} cans, ${money(priceOf(size) / size)} each`);
        $$('[data-quick-add]').forEach((b)=>{
            const f = flavours.find((x)=>x.id === b.dataset.quickAdd);
            b.setAttribute('aria-label', `Quick add ${f.name}, ${size}-pack, ${money(priceOf(size))}`);
        });
        const radio = $(`input[name="pf-pack"][value="${size}"]`);
        if (radio) radio.checked = true;
    }
    $$('input[name="pf-pack"]').forEach((r)=>r.addEventListener('change', ()=>setPack(Number(r.value))));
    $$('[data-pick-pack]').forEach((a)=>a.addEventListener('click', ()=>setPack(Number(a.dataset.pickPack))));
    setPack(12);
    const dialog = $('[data-cart]');
    const panel = $('[data-cart-panel]');
    const list = $('[data-cart-lines]');
    const tpl = $('[data-line-tpl]');
    const badge = $('[data-cart-count]');
    const cartBtn = $('[data-cart-open]');
    function render() {
        list.replaceChildren();
        let subtotal = 0, count = 0;
        lines.forEach((l)=>{
            subtotal += l.unit * l.qty;
            count += l.qty;
            const li = tpl.content.firstElementChild.cloneNode(true);
            li.style.setProperty('--c', l.color);
            if (l.img) {
                const sw = $('.swatch', li);
                sw.classList.add('has-photo');
                sw.style.backgroundImage = `url("${l.img}")`;
            }
            $('.name', li).textContent = l.name;
            $('.sub', li).textContent = l.key.startsWith('mix') ? l.sub : `${l.sub}, ${money(l.unit)} each`;
            $('.n', li).textContent = String(l.qty);
            $('.lp', li).textContent = money(l.unit * l.qty);
            const dec = $('[data-dec]', li), inc = $('[data-inc]', li);
            dec.setAttribute('aria-label', l.qty === 1 ? `Remove ${l.name}` : `One fewer ${l.name}`);
            inc.setAttribute('aria-label', `One more ${l.name}`);
            dec.addEventListener('click', ()=>change(l.key, -1));
            inc.addEventListener('click', ()=>change(l.key, 1));
            list.append(li);
        });
        $('[data-cart-empty]').hidden = count > 0;
        const ship = subtotal === 0 || subtotal >= FREE_SHIPPING ? 0 : SHIPPING;
        $('[data-subtotal]').textContent = money(subtotal);
        $('[data-shipping]').textContent = subtotal === 0 ? '$0' : ship === 0 ? 'Free' : money(ship);
        $('[data-total]').textContent = money(subtotal + ship);
        const left = Math.max(0, FREE_SHIPPING - subtotal);
        $('[data-ship-text]').textContent = subtotal === 0 ? `Spend ${money(FREE_SHIPPING)} for free shipping.` : left > 0 ? `${money(left)} away from free shipping.` : 'Free shipping unlocked.';
        $('[data-ship-fill]').style.width = `${Math.min(100, subtotal / FREE_SHIPPING * 100)}%`;
        $('[data-ship-bar]').setAttribute('aria-valuenow', String(Math.min(FREE_SHIPPING, subtotal)));
        badge.textContent = String(count);
        cartBtn.setAttribute('aria-label', `Open cart, ${count} ${count === 1 ? 'pack' : 'packs'}`);
        return count;
    }
    function change(key, d) {
        const l = lines.get(key);
        if (!l) return;
        l.qty += d;
        if (l.qty <= 0) {
            lines.delete(key);
            say(`${l.name} removed.`);
        }
        render();
        const first = $('[data-inc]', list);
        if (!lines.has(key)) (first ?? $('[data-cart-close]')).focus();
        else $$('.line', list)[Array.from(lines.keys()).indexOf(key)]?.querySelector(d > 0 ? '[data-inc]' : '[data-dec]')?.focus();
    }
    function add(line, from) {
        const l = lines.get(line.key);
        if (l) l.qty++;
        else lines.set(line.key, {
            ...line,
            qty: 1
        });
        render();
        say(`Added ${line.name}, ${line.sub}. Cart total ${$('[data-total]').textContent}.`);
        if (!reduce && !line.key.startsWith("mix-")) {
            if (from) fly(from, line.color);
            gsap.fromTo(badge, {
                scale: 1.9
            }, {
                scale: 1,
                duration: 0.9,
                ease: 'elastic.out(1.1, 0.3)',
                delay: from ? 0.45 : 0
            });
            gsap.fromTo(cartBtn, {
                rotate: -8
            }, {
                rotate: 0,
                duration: 0.9,
                ease: 'elastic.out(1.2, 0.3)',
                delay: from ? 0.45 : 0
            });
        }
    }
    function fly(from, color) {
        const a = from.getBoundingClientRect(), b = badge.getBoundingClientRect();
        const dot = document.createElement('span');
        dot.setAttribute('aria-hidden', 'true');
        Object.assign(dot.style, {
            position: 'fixed',
            left: `${a.left + a.width / 2 - 14}px`,
            top: `${a.top + a.height / 2 - 14}px`,
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: color,
            boxShadow: '0 0 0 2px #2A1740',
            zIndex: '9998',
            pointerEvents: 'none'
        });
        document.body.append(dot);
        const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
        gsap.timeline({
            onComplete: ()=>dot.remove()
        }).to(dot, {
            x: dx,
            duration: 0.5,
            ease: 'power1.in'
        }, 0).to(dot, {
            y: dy,
            duration: 0.5,
            ease: 'back.in(2.2)'
        }, 0).to(dot, {
            scale: 0.4,
            duration: 0.15
        }, 0.38);
    }
    $$('[data-quick-add]').forEach((btn)=>{
        btn.addEventListener('click', ()=>{
            const f = flavours.find((x)=>x.id === btn.dataset.quickAdd);
            add({
                key: `${f.id}-${pack}`,
                name: f.name,
                sub: `${pack}-pack`,
                color: f.body,
                img: canImgs[f.id],
                unit: priceOf(pack)
            }, btn);
        });
    });
    function open() {
        if (dialog.open) return;
        dialog.showModal();
        if (!reduce) gsap.fromTo(panel, {
            xPercent: 100
        }, {
            xPercent: 0,
            duration: 0.7,
            ease: 'elastic.out(0.9, 0.8)'
        });
    }
    function close() {
        if (!dialog.open) return;
        if (reduce) {
            dialog.close();
            return;
        }
        gsap.to(panel, {
            xPercent: 105,
            duration: 0.3,
            ease: 'power2.in',
            onComplete: ()=>dialog.close()
        });
    }
    cartBtn.addEventListener('click', open);
    $('[data-cart-close]').addEventListener('click', close);
    dialog.addEventListener('cancel', (e)=>{
        e.preventDefault();
        close();
    });
    dialog.addEventListener('click', (e)=>{
        if (e.target === dialog) close();
    });
    $('[data-checkout]').addEventListener('click', (e)=>{
        e.preventDefault();
        say('Checkout is a placeholder in this concept.');
    });
    const mix = $('[data-mix]');
    if (mix) {
        const picks = [];
        const slots = $$('[data-mix-slots] .slot', mix);
        const submit = $('[data-mix-submit]', mix);
        const drawMix = (popIndex = -1)=>{
            slots.forEach((s, i)=>{
                const id = picks[i], f = flavours.find((x)=>x.id === id);
                s.classList.toggle('filled', !!f);
                s.disabled = !f;
                s.style.setProperty('--c', f ? f.body : 'transparent');
                s.style.setProperty('--t', f ? f.tint : 'transparent');
                const img = f ? canImgs[f.id] : undefined;
                s.classList.toggle('has-photo', !!img);
                if (img) s.style.setProperty('--img', `url("${img}")`);
                else s.style.removeProperty('--img');
                s.setAttribute('aria-label', f ? `Slot ${i + 1}, ${f.name}. Remove` : `Slot ${i + 1}, empty`);
            });
            $('[data-mix-count]', mix).textContent = String(picks.length);
            $('[data-mix-bar]', mix).style.width = `${picks.length / MIX_SIZE * 100}%`;
            const left = MIX_SIZE - picks.length;
            $('[data-mix-label]', mix).textContent = left > 0 ? `Pick ${left} more ${left === 1 ? 'can' : 'cans'}` : `Add mixed 12-pack, ${money(MIX_PRICE)}`;
            submit.setAttribute('aria-disabled', String(left > 0));
            if (popIndex >= 0 && !reduce) gsap.fromTo(slots[popIndex].firstElementChild, {
                scale: 0.3,
                y: -30
            }, {
                scale: 1,
                y: 0,
                duration: 0.7,
                ease: 'elastic.out(1.1, 0.4)'
            });
        };
        $$('[data-mix-add]', mix).forEach((b)=>b.addEventListener('click', ()=>{
                if (picks.length >= MIX_SIZE) {
                    say('Your box is full. Add it to the cart or take a can out.');
                    return;
                }
                picks.push(b.dataset.mixAdd);
                drawMix(picks.length - 1);
                const f = flavours.find((x)=>x.id === b.dataset.mixAdd);
                say(`${f.name} added. ${picks.length} of ${MIX_SIZE}.`);
            }));
        slots.forEach((s, i)=>s.addEventListener('click', ()=>{
                if (!picks[i]) return;
                const f = flavours.find((x)=>x.id === picks[i]);
                picks.splice(i, 1);
                drawMix();
                say(`${f.name} removed. ${picks.length} of ${MIX_SIZE}.`);
                (slots[Math.min(i, picks.length - 1)] ?? $('[data-mix-add]', mix))?.focus();
            }));
        $('[data-mix-random]', mix).addEventListener('click', ()=>{
            const start = picks.length;
            while(picks.length < MIX_SIZE)picks.push(flavours[Math.floor(Math.random() * flavours.length)].id);
            drawMix();
            if (!reduce && start < MIX_SIZE) gsap.fromTo(slots.slice(start).map((s)=>s.firstElementChild), {
                scale: 0.3,
                y: -30
            }, {
                scale: 1,
                y: 0,
                duration: 0.7,
                ease: 'elastic.out(1.1, 0.4)',
                stagger: 0.04
            });
            say(`Box filled. ${MIX_SIZE} of ${MIX_SIZE}.`);
        });
        $('[data-mix-clear]', mix).addEventListener('click', ()=>{
            picks.length = 0;
            drawMix();
            say('Box emptied.');
        });
        submit.addEventListener('click', ()=>{
            if (picks.length < MIX_SIZE) {
                say(`Pick ${MIX_SIZE - picks.length} more cans first.`);
                return;
            }
            const counts = flavours.map((f)=>[
                    f,
                    picks.filter((p)=>p === f.id).length
                ]).filter(([, n])=>n > 0);
            const sub = counts.map(([f, n])=>`${n} ${f.name}`).join(', ');
            if (!prefersReducedMotion()) packTwelve(slots, [
                ...picks
            ], canImgs, cartBtn);
            add({
                key: `mix-${[
                    ...picks
                ].sort().join('')}`,
                name: 'Mixed 12-pack',
                sub,
                color: '#A991DE',
                unit: MIX_PRICE
            }, submit);
            picks.length = 0;
            drawMix();
        });
        drawMix();
    }
    render();
}
// Stickers are free bodies. The original CSS positions are only the launch positions.
export function initStickerPit(root) {
    const pit = root.querySelector('[data-pit]');
    if (!pit) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const dt = 1 / 120;
    const clamp = (value,limit) => Math.max(-limit,Math.min(limit,value));
    let W = pit.clientWidth, H = pit.clientHeight;
    let started = false, visible = false, z = 10;
    let raf = 0, last = 0, elapsed = 0, rest = 0;
    const bodies = Array.from(pit.querySelectorAll('[data-sticker]'), el => {
        const angle = parseFloat(el.style.rotate);
        el.style.rotate = '0deg';
        return {el, inner:el.firstElementChild, a:angle, vx:0, vy:0, va:0, pointer:null};
    });
    function render(b) {
        b.el.style.transform = `translate3d(${b.x - b.x0}px,${b.y - b.y0}px,0) rotate(${b.a}deg)`;
    }
    function contain(b) {
        const edge = b.edge * (b.pointer === null ? 1 : 1.045);
        b.x = Math.min(W-edge,Math.max(edge,b.x));
        b.y = Math.min(H-edge,Math.max(edge,b.y));
    }
    function resize() {
        const oldW = W, oldH = H;
        W = pit.clientWidth;
        H = pit.clientHeight;
        for (const b of bodies) {
            const w = b.el.offsetWidth, h = b.el.offsetHeight;
            b.x0 = b.el.offsetLeft + w / 2;
            b.y0 = b.el.offsetTop + h / 2;
            // Paper edges can overlap slightly; keep the full artwork inside the tray.
            b.r = w * .418;
            b.edge = w * .507;
            if (started && oldW && oldH) {
                b.x *= W / oldW;
                b.y = H - (oldH-b.y) * W / oldW;
                b.vx *= W / oldW;
                b.vy *= H / oldH;
                contain(b);
            } else {
                b.x = b.x0;
                b.y = b.y0;
            }
            render(b);
        }
        if (started && (oldW !== W || oldH !== H)) wake();
    }
    function step() {
        for (const b of bodies) {
            b.prevX = b.x;
            b.prevY = b.y;
            b.prevA = b.a;
            if (b.pointer !== null) continue;
            b.vy += 5.4 * H * dt;
            b.vx *= .996;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            // Let each cut-out tumble a little without turning its lettering upside down.
            b.va *= .975;
            b.a += b.va * dt;
            if (Math.abs(b.a) > 21) {
                b.a = clamp(b.a,21);
                b.va *= -.48;
            }
            if (b.x < b.edge || b.x > W-b.edge) b.vx *= -.46;
            if (b.y < b.edge) b.vy = Math.abs(b.vy)*.36;
            if (b.y > H-b.edge) {
                b.vy = b.vy > H*.29 ? -b.vy*.37 : 0;
                b.vx *= .78;
                const rolling = Math.abs(b.vx) > W*.045 ? clamp(b.vx/b.r*38,130) : 0;
                b.va += (rolling-b.va)*.13;
            }
            contain(b);
        }
        // Resolve the pile more than once per tick, including wall contacts.
        for (let pass=0; pass<5; pass++) {
            for (let i=0; i<bodies.length; i++) {
                const p = bodies[i];
                for (let j=i+1; j<bodies.length; j++) {
                    const q = bodies[j];
                    if (p.pointer !== null && q.pointer !== null) continue;
                    const dx=q.x-p.x, dy=q.y-p.y, min=p.r+q.r;
                    if (dx*dx+dy*dy >= min*min) continue;
                    const d=Math.hypot(dx,dy), nx=d ? dx/d : 1, ny=d ? dy/d : 0;
                    const wp=p.pointer !== null ? 0 : q.pointer !== null ? 1 : .5;
                    const wq=1-wp;
                    p.x -= nx*(min-d)*wp;
                    p.y -= ny*(min-d)*wp;
                    q.x += nx*(min-d)*wq;
                    q.y += ny*(min-d)*wq;
                    const closing=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;
                    if (closing <= 0) continue;
                    const impulse=closing*(closing > H*.28 ? 1.34 : 1);
                    p.vx -= nx*impulse*wp;
                    p.vy -= ny*impulse*wp;
                    q.vx += nx*impulse*wq;
                    q.vy += ny*impulse*wq;
                    if (closing > H*.28) {
                        p.va -= nx*impulse/H*68*wp;
                        q.va += nx*impulse/H*68*wq;
                    }
                }
            }
            bodies.forEach(contain);
        }
        // Measure movement after contact resolution, not the gravity impulse at rest.
        const moving = bodies.some(b => b.pointer !== null ||
            Math.hypot(b.x-b.prevX,b.y-b.prevY) > H * .00028 || Math.abs(b.a-b.prevA) > .045);
        rest = moving ? 0 : rest + 1;
    }
    function frame(now) {
        raf = 0;
        if (!visible || motion.matches) return;
        elapsed += Math.min(.06,(now-last)/1000);
        last = now;
        while (elapsed >= dt && rest < 24) {
            step();
            elapsed -= dt;
        }
        bodies.forEach(render);
        if (rest < 24) raf = requestAnimationFrame(frame);
    }
    function wake() {
        if (!started || !visible || motion.matches || raf) return;
        rest = 0;
        last = performance.now();
        raf = requestAnimationFrame(frame);
    }
    function toss() {
        started = true;
        bodies.forEach((b,i) => {
            b.vy = -H * [.84,1.22,.94,1.18,1.37,1.12,1.5,1.18,1.41][i];
            b.vx = W * [.72,-.36,-.54,.43,-.17,.42,-.31,.56,-.48][i];
            b.va = i%2 ? -105 : 98;
        });
        if (motion.matches) {
            // Produce the same resting pile in one paint, without animating it.
            for (let i=0; i<360 && rest<24; i++) step();
            bodies.forEach(render);
            rest = 24;
            return;
        }
        gsap.fromTo(pit,{x:-6},{x:0,duration:.6,ease:'elastic.out(1.4, 0.2)'});
        wake();
    }
    for (const b of bodies) {
        let ox,oy,lastMove,svx,svy;
        b.el.addEventListener('pointerdown',e => {
            if (e.button!==0 || b.pointer!==null) return;
            e.preventDefault();
            const rect=pit.getBoundingClientRect();
            started=true;
            b.pointer=e.pointerId;
            b.el.setPointerCapture(e.pointerId);
            b.vx=b.vy=b.va=svx=svy=0;
            ox=e.clientX-rect.left-b.x;
            oy=e.clientY-rect.top-b.y;
            lastMove=e.timeStamp;
            b.el.style.zIndex=String(++z);
            b.el.classList.add('is-held');
            if (!motion.matches) gsap.to(b.inner,{scale:1.06,duration:.25,overwrite:true});
            wake();
        });
        b.el.addEventListener('pointermove',e => {
            if (b.pointer!==e.pointerId) return;
            const rect=pit.getBoundingClientRect(), x=b.x, y=b.y;
            b.x=e.clientX-rect.left-ox;
            b.y=e.clientY-rect.top-oy;
            contain(b);
            const seconds=Math.max(8,e.timeStamp-lastMove)/1000;
            svx=svx*.4+(b.x-x)/seconds*.6;
            svy=svy*.4+(b.y-y)/seconds*.6;
            lastMove=e.timeStamp;
            render(b);
        });
        const release=e=>{
            if (b.pointer!==e.pointerId) return;
            b.pointer=null;
            const fling=e.type==='pointerup' && e.timeStamp-lastMove<80;
            b.vx=fling ? clamp(svx,W*4) : 0;
            b.vy=fling ? clamp(svy,H*5) : 0;
            b.va=clamp(b.vx/W*120,280);
            b.el.classList.remove('is-held');
            gsap.to(b.inner,{scale:1,duration:motion.matches?0:.36,overwrite:true});
            wake();
        };
        for(const event of ['pointerup','pointercancel','lostpointercapture']) b.el.addEventListener(event,release);
    }
    resize();
    if (motion.matches) toss();
    new ResizeObserver(resize).observe(pit);
    new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting;
        if (!visible) return;
        if (!started && entry.intersectionRatio>=.35) toss();
        else if (rest<24) wake();
    },{threshold:[0,.35]}).observe(pit);
}


initShop();
initStickerPit(document.querySelector('[data-sticker-root]'));
initSprings();

const form=document.querySelector('[data-news]');
form.addEventListener('submit', event => {
  event.preventDefault();
  const input=form.querySelector('input');
  const message=document.querySelector('[data-news-msg]');
  if(input.checkValidity()){
    input.removeAttribute('aria-invalid');
    message.textContent='You are on the list. In this concept no email is sent.';
    form.reset();
  }else{
    input.setAttribute('aria-invalid','true');
    message.textContent='Enter an email address like name@example.com.';
    input.focus();
  }
});
