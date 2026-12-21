/* ST ERP · UI behaviour and generic chart rendering only. Demo data is in index.html. */
(() => {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s),
        $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const body = document.body,
        sidebar = $('#sidebar'),
        backdrop = $('#sidebarBackdrop');
    const DATA = JSON.parse($('#chart-data').textContent);
    const dashboardSections = $$('.content-wrap > section:not(#moduleWorkspace), .content-wrap > .filter-status, .content-wrap > .app-footer');
    let charts = {},
        stageMode = 'bar';
    const grad = (a, b, vert) => new echarts.graphic.LinearGradient(0, 0, vert ? 0 : 1, vert ? 1 : 0, [{ offset: 0, color: a }, { offset: 1, color: b }]);
    const axis = { axisLine: { lineStyle: { color: '#e9edf3' } }, axisTick: { show: false }, axisLabel: { color: '#8b96a8', fontSize: 9.5 }, splitLine: { lineStyle: { color: '#f0f2f6' } } };

    function makeChart(id, option) {
        const el = $('#' + id);
        if (!el || !window.echarts) return null;
        try {
            const c = echarts.init(el, null, { renderer: 'canvas' });
            c.setOption(option);
            charts[id] = c;
            if (window.ResizeObserver) new ResizeObserver(() => c.resize()).observe(el);
            return c;
        } catch (err) {
            console.error('Chart failed:', id, err);
            el.innerHTML = '<div style="padding:20px;color:#98a2b3;font-size:11px">Chart could not load</div>';
            return null
        }
    }

    function resize() { Object.values(charts).forEach(c => c.resize()) }

    function initDates() {
        if (window.flatpickr) {
            flatpickr('#dateFrom', { dateFormat: 'm/d/Y', defaultDate: '10/01/2026' });
            flatpickr('#dateTo', { dateFormat: 'm/d/Y', defaultDate: '12/20/2026' })
        }
        ['factoryFilter', 'floorFilter', 'lineFilter', 'shiftFilter'].forEach(id => { const el = $('#' + id); if (el && window.TomSelect) new TomSelect(el, { create: false, allowEmptyOption: true, controlInput: null }) })
    }

    function initSparklines() {
        $$('.sparkline').forEach((el, k) => {
            const v = (el.dataset.values || '').split(',').map(Number).filter(Number.isFinite);
            if (!v.length) return;
            const w = 150,
                h = 30,
                lo = Math.min(...v),
                span = Math.max(...v) - lo || 1,
                pts = v.map((n, i) => `${(i/(v.length-1)*w).toFixed(1)},${(h-3-(n-lo)/span*(h-8)).toFixed(1)}`).join(' '),
                col = getComputedStyle(el.closest('.kpi-card')).borderTopColor;
            el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="sg${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".28"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><polygon points="0,${h} ${pts} ${w},${h}" fill="url(#sg${k})"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`
        })
    }

    function stageOption(mode) {
        const s = DATA.stage,
            names = ['Cutting', 'Input', 'Sewing', 'Finishing'],
            values = [s.cut, s.input, s.sewing, s.finish],
            colors = [
                ['#8fb2fb', '#2f6be0'],
                ['#c3b1fa', '#7446dc'],
                ['#79e2d3', '#0f9b8c'],
                ['#fc9fa8', '#d32f45']
            ],
            isLine = mode === 'line',
            isStack = mode === 'stack';

        return {
            tooltip: {
                trigger: 'axis',
                confine: true,
                backgroundColor: '#17233f',
                borderWidth: 0,
                padding: [10, 12],
                textStyle: { color: '#fff', fontSize: 11 },
                axisPointer: { type: 'line', lineStyle: { type: 'dashed', color: '#94a3b8' } },
                valueFormatter: v => v + 'k'
            },
            legend: { top: 0, right: 0, itemWidth: isLine ? 16 : 10, itemHeight: isLine ? 8 : 7, itemGap: 10, textStyle: { fontSize: 10, color: '#64748b' } },
            grid: { left: 38, right: 8, top: 36, bottom: 26 },
            // mouse wheel / pinch = zoom, drag / swipe = move, double click = reset
            dataZoom: [
                { type: 'inside', minValueSpan: 3, zoomOnMouseWheel: true, moveOnMouseMove: true, preventDefaultMouseMove: false }
            ],
            xAxis: { type: 'category', data: s.days || ['1', '3', '5', '7', '9', '11', '13', '15', '17', '19', '21', '23'], ...axis },
            yAxis: { type: 'value', ...axis, axisLabel: { ...axis.axisLabel, formatter: '{value}k' }, splitLine: { lineStyle: { color: '#eef1f6', type: 'dashed' } } },
            series: names.map((name, i) => {
                const main = colors[i][1];
                return {
                    name,
                    type: isLine ? 'line' : 'bar',
                    stack: isStack ? 'total' : null,
                    smooth: .4,
                    smoothMonotone: 'x',        // curve never goes below zero
                    symbol: 'circle',
                    symbolSize: 7,
                    showSymbol: false,          // dot only on hover / tap
                    lineStyle: { width: 2.5, color: main },
                    areaStyle: isLine ? { color: grad(main + '2e', main + '05', true), opacity: 1 } : null,
                    barMaxWidth: isStack ? 22 : 10,
                    barGap: '15%',
                    emphasis: { focus: 'series' },
                    data: values[i],
                    itemStyle: {
                        color: isLine ? main : grad(colors[i][0], main, true),
                        borderRadius: isStack ? 0 : [3, 3, 0, 0]
                    }
                };
            })
        };
    }

    function gaugeOption(value, c1, c2) {
        // arc thickness + text size for each card width
        const size = (width, fontSize) => ({
            series: [{ progress: { width }, axisLine: { lineStyle: { width } }, detail: { fontSize } }]
        });

        return {
            baseOption: {
                series: [{
                    type: 'gauge',
                    startAngle: 220,
                    endAngle: -40,
                    center: ['50%', '55%'],
                    radius: '96%',
                    min: 0,
                    max: 100,
                    progress: { show: true, roundCap: true, itemStyle: { color: grad(c1, c2) } },
                    axisLine: { roundCap: true, lineStyle: { color: [[1, '#eef1f7']] } },
                    pointer: { show: false },
                    axisTick: { show: false },
                    splitLine: { show: false },
                    axisLabel: { show: false },
                    title: { show: false },
                    detail: {
                        offsetCenter: [0, '6%'],
                        valueAnimation: true,
                        fontFamily: 'Inter, system-ui, sans-serif',
                        fontWeight: 800,
                        color: '#0f1a33',
                        formatter: v => v.toFixed(1) + '%'
                    },
                    data: [{ value }]
                }]
            },
            media: [
                { query: { maxWidth: 220 }, option: size(11, 22) },
                { option: size(14, 30) }
            ]
        };
    }

    /* ===== Efficiency heatmap: line × day ===== */
    const isTouch = () => matchMedia('(pointer: coarse)').matches;

    function heatValue(line, x, y) {
        // real data: DATA.heat[lineIndex][dayIndex] (null = no production)
        if (DATA.heat) return DATA.heat[y]?.[x] ?? null;
        // demo data until API integration
        const base = DATA.lineRates[DATA.lineNames.indexOf(line)] ?? 70;
        return Math.max(0, Math.min(100, Math.round(base + ((x * 37 + y * 23) % 41) - 20)));
    }

    function heatOption(compact) {
        const days = DATA.heatDays,
            lines = DATA.heatLines,
            cells = [];

        lines.forEach((line, y) => days.forEach((day, x) => {
            const v = heatValue(line, x, y);
            if (v === null) return;
            cells.push({ value: [x, y, v], label: { color: v >= 62 || v <= 30 ? '#fff' : '#334155' } });
        }));

        const label = { color: '#64748b', fontSize: compact ? 9 : 10.5 };

        return {
            tooltip: {
                confine: true,
                backgroundColor: '#17233f',
                borderWidth: 0,
                padding: [10, 12],
                textStyle: { color: '#fff', fontSize: 11 },
                formatter: p => `<b>Line ${lines[p.value[1]]} · ${days[p.value[0]]}</b><br>Efficiency: <b>${p.value[2]}%</b><br><span style="opacity:.7">${isTouch() ? 'Tap again' : 'Click'} to open efficiency report</span>`
            },
            grid: compact ? { left: 40, right: 2, top: 2, bottom: 72 } : { left: 44, right: 72, top: 2, bottom: 26 },
            // small screen: 7 days at a time, swipe sideways for older days
            dataZoom: compact ? [{
                type: 'inside',
                startValue: Math.max(0, days.length - 7),
                endValue: days.length - 1,
                zoomLock: true,
                zoomOnMouseWheel: false,
                moveOnMouseWheel: false,
                preventDefaultMouseMove: false
            }] : [],
            xAxis: { type: 'category', data: days, axisLine: { show: false }, axisTick: { show: false }, axisLabel: label },
            yAxis: { type: 'category', data: lines, inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { ...label, fontWeight: 700, interval: 0 } },
            visualMap: {
                type: 'continuous',
                min: 20,
                max: 70,
                calculable: true,
                orient: compact ? 'horizontal' : 'vertical',
                ...(compact ? { left: 'center', bottom: 4 } : { right: 6, top: 'middle' }),
                itemWidth: compact ? 12 : 20,
                itemHeight: compact ? 170 : 140,
                text: ['High', 'Low'],
                textStyle: { fontSize: 10, color: '#64748b' },
                inRange: { color: ['#d32f45', '#f28c0f', '#fde68a', '#86efac', '#059669'] }
            },
            series: [{
                type: 'heatmap',
                data: cells,
                label: { show: true, fontSize: compact ? 9 : 10, fontWeight: 700, formatter: p => p.value[2] },
                itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 4 },
                emphasis: { itemStyle: { borderColor: '#0f1a33', borderWidth: 2 } }
            }]
        };
    }

    function initHeatmap() {
        const el = $('#heatmapChart');
        if (!el) return;
        const narrow = () => el.clientWidth < 600;
        const fit = c => { el.style.height = DATA.heatLines.length * 22 + (c ? 76 : 30) + 'px' };
        let compact = narrow(),
            lastCell = '';
        fit(compact);

        const chart = makeChart('heatmapChart', heatOption(compact));
        if (!chart) return;

        chart.on('click', p => {
            const key = p.value[0] + '-' + p.value[1];
            // touch: first tap shows the value, second tap opens the report
            if (isTouch() && key !== lastCell) {
                lastCell = key;
                return;
            }
            openModule('Reports', 'Efficiency Report');
        });

        if (window.ResizeObserver) new ResizeObserver(() => {
            if (!el.clientWidth || narrow() === compact) return;
            compact = narrow();
            fit(compact);
            chart.setOption(heatOption(compact), true);
            chart.resize();
        }).observe(el);
    }

    function initCharts() {
        // value comes from the KPI card, so both always match
        const kpi = key => parseFloat($(`.kpi-card[data-kpi="${key}"] .kpi-value`)?.textContent) || 0;
        makeChart('efficiencyGauge', gaugeOption(kpi('efficiency'), '#63c2b6', '#0f9b8c'));
        makeChart('achievementGauge', gaugeOption(kpi('achievement'), '#f0b45c', '#ee8a06'));
        const daily = makeChart('dailyChart', {
            tooltip: { trigger: 'axis' },
            grid: { left: 44, right: 40, top: 14, bottom: 58 },
            dataZoom: [{ type: 'inside' }, { type: 'slider', height: 14, bottom: 8, borderColor: 'transparent', backgroundColor: '#f1f4f9', fillerColor: 'rgba(57,121,233,.14)', showDetail: false }],
            xAxis: { type: 'category', data: DATA.days, ...axis },
            yAxis: [{ type: 'value', ...axis, axisLabel: {...axis.axisLabel, formatter: '{value}k' } }, { type: 'value', min: 0, max: 100, axisLabel: { formatter: '{value}%', color: '#8b96a8', fontSize: 9.5 }, splitLine: { show: false } }],
            series: [
                { name: 'Target', type: 'bar', data: DATA.target, barWidth: '58%', itemStyle: { color: '#e3e9f2', borderRadius: [3, 3, 0, 0] } },
                { name: 'Output', type: 'bar', barGap: '-100%', barWidth: '58%', z: 3, data: DATA.output.map((v, i) => ({ value: v, itemStyle: DATA.achievement[i] < 75 ? { color: grad('#ffc15e', '#f08a00', true) } : undefined })), itemStyle: { color: grad('#5e9bff', '#2f6be0', true), borderRadius: [3, 3, 0, 0] } },
                { name: 'Efficiency', type: 'line', yAxisIndex: 1, z: 4, data: DATA.efficiency, smooth: true, symbol: 'circle', symbolSize: 6, lineStyle: { width: 2.5, color: '#16a99a' }, itemStyle: { color: '#fff', borderColor: '#16a99a', borderWidth: 2 } },
                { name: 'Achievement', type: 'line', yAxisIndex: 1, z: 4, data: DATA.achievement, smooth: true, symbol: 'none', lineStyle: { width: 1.5, type: 'dashed', color: '#efa638' } }
            ]
        });
        if (daily) daily.on('click', () => openModule('Reports', 'Efficiency Report'));
        const stage = makeChart('stageChart', stageOption(stageMode));
        // double click / double tap on chart = reset zoom
        if (stage) stage.getZr().on('dblclick', () => stage.dispatchAction({ type: 'dataZoom', start: 0, end: 100 }));
        makeChart('profitChart', { tooltip: { trigger: 'axis' }, legend: { top: 0, textStyle: { fontSize: 8 } }, grid: { left: 40, right: 40, top: 28, bottom: 25 }, xAxis: { type: 'category', data: DATA.days.slice(0, 15), ...axis }, yAxis: [{ type: 'value', ...axis, axisLabel: {...axis.axisLabel, formatter: '${value}k' } }, { type: 'value', ...axis, splitLine: { show: false }, axisLabel: {...axis.axisLabel, formatter: '${value}k' } }], series: [{ name: 'Daily P/L', type: 'bar', data: DATA.profit, barMaxWidth: 12, itemStyle: { color: p => p.value < 0 ? '#e5535f' : '#20bd91', borderRadius: [3, 3, 0, 0] } }, { name: 'Cumulative', type: 'line', yAxisIndex: 1, data: DATA.cumulative, smooth: true, symbol: 'none', lineStyle: { color: '#1e293b', width: 2.2 }, areaStyle: { color: 'rgba(30,41,59,.07)' } }] });
        const ranking = makeChart('rankingChart', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, grid: { left: 48, right: 48, top: 8, bottom: 22 }, xAxis: { type: 'value', max: 85, ...axis }, yAxis: { type: 'category', inverse: true, data: DATA.lineNames, axisLabel: { fontSize: 9.5, color: '#64748b', fontWeight: 600 }, axisLine: { show: false }, axisTick: { show: false } }, series: [{ type: 'bar', data: DATA.lineRates, barWidth: '62%', barMaxWidth: 11, itemStyle: { borderRadius: [0, 6, 6, 0], color: p => p.value >= 55 ? grad('#9adcb4', '#1f9d5c') : p.value >= 40 ? grad('#f9d28c', '#f29d1f') : grad('#f6a9b1', '#dc4a5a') }, label: { show: true, position: 'right', fontSize: 9, fontWeight: 700, color: '#64748b', formatter: '{c}%' } }] });
        if (ranking) ranking.on('click', p => {
            const el = $('#lineFilter');
            if (el.tomselect) el.tomselect.setValue(p.name);
            else el.value = p.name;
            applyFilters()
        });
        makeChart('floorChart', { tooltip: { trigger: 'axis' }, grid: { left: 35, right: 10, top: 22, bottom: 24 }, xAxis: { type: 'category', data: ['1st Floor', '2nd Floor', '3rd Floor'], ...axis }, yAxis: { type: 'value', max: 100, ...axis }, series: [{ name: 'Efficiency %', type: 'bar', barWidth: 20, data: DATA.floorEfficiency, label: { show: true, position: 'top', fontSize: 9, fontWeight: 700, formatter: '{c}%' }, itemStyle: { color: grad('#7fe0d2', '#0fa293', true), borderRadius: [5, 5, 0, 0] } }, { name: 'Achievement %', type: 'bar', barWidth: 20, data: DATA.floorAchievement, label: { show: true, position: 'top', fontSize: 9, fontWeight: 700, formatter: '{c}%' }, itemStyle: { color: grad('#f9c57a', '#ec9416', true), borderRadius: [5, 5, 0, 0] } }] });
                makeChart('buyerChart', {
            baseOption: {
                color: ['#3b78e7', '#19a99a', '#8b5cf6', '#f59e0b', '#ef4444', '#14b8a6', '#22a35f', '#b4701a', '#94a3b8'],
                tooltip: { trigger: 'item', confine: true, formatter: '{b}: {d}%' },
                title: { text: '1.1M', subtext: 'PCS', textAlign: 'center', itemGap: 2, textStyle: { fontSize: 17, fontWeight: 800, color: '#253149' }, subtextStyle: { fontSize: 9, color: '#98a2b3' } },
                legend: { textStyle: { fontSize: 10, color: '#64748b' }, itemWidth: 8, itemHeight: 8 },
                series: [{ type: 'pie', label: { show: false }, itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 5 }, data: DATA.buyers.map(([name, value]) => ({ name, value })) }]
            },
            media: [
                {   // narrow card: list below the donut
                    query: { maxWidth: 420 },
                    option: {
                        title: { left: '50%', top: '29%' },
                        legend: { orient: 'horizontal', left: 'center', right: 'auto', top: 'auto', bottom: 0, itemGap: 8 },
                        series: [{ center: ['50%', '36%'], radius: ['40%', '60%'] }]
                    }
                },
                {   // wide card: list on the right
                    option: {
                        title: { left: '32%', top: '41%' },
                        legend: { orient: 'vertical', left: 'auto', right: 4, top: 'middle', bottom: 'auto', itemGap: 9 },
                        series: [{ center: ['32%', '50%'], radius: ['52%', '78%'] }]
                    }
                }
            ]
        });
        initHeatmap();
        makeChart('hourlyChart', { tooltip: { trigger: 'axis' }, grid: { left: 30, right: 10, top: 10, bottom: 25 }, xAxis: { type: 'category', data: ['8', '9', '10', '11', '12', '1', '2', '3', '4', '5', '6', '7'], ...axis }, yAxis: { type: 'value', ...axis }, series: [{ type: 'line', data: DATA.hourly, smooth: true, symbol: 'circle', symbolSize: 4, lineStyle: { color: '#8158d8', width: 2 }, itemStyle: { color: '#8158d8' }, areaStyle: { color: 'rgba(129,88,216,.08)' } }] });
    }

    function initExtras() {
        const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        const box = $('#cmdk'), input = $('#cmdkInput'), list = $('#cmdkList');
        const pages = $$('.main-nav .module-link, .main-nav .sub-link').map(a => ({
            name: a.dataset.page || a.dataset.module,
            group: a.closest('.nav-module')?.dataset.navModule || '',
            icon: a.querySelector('i').className,
            href: a.getAttribute('href')
        }));
        let shown = [], active = 0, lastFocus = null;

        const setActive = (i, scroll = true) => {
            const items = $$('button', list);
            if (!items.length) return input.removeAttribute('aria-activedescendant');
            active = (i + items.length) % items.length;
            items.forEach((b, n) => {
                b.classList.toggle('is-active', n === active);
                b.setAttribute('aria-selected', String(n === active));
            });
            input.setAttribute('aria-activedescendant', items[active].id);
            if (scroll) items[active].scrollIntoView({ block: 'nearest' });
        };

        const render = q => {
            q = q.trim().toLowerCase();
            const words = q.split(/\s+/);
            shown = pages.filter(x => words.every(w => (x.name + ' ' + x.group).toLowerCase().includes(w)));
            if (q) shown.sort((a, b) => b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q));
            list.innerHTML = shown.length
                ? shown.map((x, i) => `<button type="button" role="option" tabindex="-1" id="cmdk-${i}" data-i="${i}"><i class="${x.icon}" aria-hidden="true"></i><span>${esc(x.name)}</span><small>${esc(x.group)}</small></button>`).join('')
                : '<p class="cmdk-empty">No matching page. Try another name.</p>';
            list.scrollTop = 0;
            setActive(0, false);
        };

        const fit = () => {
            if (window.visualViewport) box.style.setProperty('--vvh', visualViewport.height + 'px');
        };
        const open = () => {
            if (!box.hidden) return;
            lastFocus = document.activeElement;
            box.hidden = false;
            body.classList.add('cmdk-open');
            input.value = '';
            fit();
            render('');
            input.focus();
        };
        const close = () => {
            if (box.hidden) return;
            box.hidden = true;
            body.classList.remove('cmdk-open');
            lastFocus?.focus({ preventScroll: true });
        };
        const go = i => {
            const x = shown[i];
            if (!x) return;
            close();
            if (x.name === 'Dashboard' && !x.group) showDashboard();
            else if (x.href === '#') openModule(x.name, x.name);
            else location.href = x.href;
        };

        window.visualViewport?.addEventListener('resize', fit);
        $('#searchBtn').addEventListener('click', open);
        $('#cmdkClose').addEventListener('click', close);
        box.addEventListener('click', e => { if (e.target === box) close(); });
        input.addEventListener('input', () => render(input.value));
        input.addEventListener('keydown', e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
            else if (e.key === 'Enter') { e.preventDefault(); go(active); }
            else if (e.key === 'Tab') e.preventDefault();
        });
        list.addEventListener('mousemove', e => {
            const b = e.target.closest('button');
            if (b && +b.dataset.i !== active) setActive(+b.dataset.i, false);
        });
        list.addEventListener('click', e => {
            const b = e.target.closest('button');
            if (b) go(+b.dataset.i);
        });
        addEventListener('keydown', e => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                open();
            }
            if (e.key === 'Escape') close();
        });
        $$('[data-step]').forEach(b => b.addEventListener('click', () => {
            const fp = $('#' + b.dataset.target)._flatpickr;
            if (!fp) return;
            const d = new Date(fp.selectedDates[0] || Date.now());
            d.setDate(d.getDate() + Number(b.dataset.step));
            fp.setDate(d, true)
        }));
        $$('[data-today]').forEach(b => b.addEventListener('click', () => $('#' + b.dataset.today)._flatpickr ?.setDate(new Date(), true)));
        let timer;
        $('#autoRefresh').addEventListener('change', e => {
            clearInterval(timer);
            if (e.target.checked) {
                timer = setInterval(() => { $('#filterStatus').textContent = 'Auto-refreshed at ' + $('#liveClock').textContent + '. Connect your API to load live data.' }, 300000);
                $('#filterStatus').textContent = 'Auto-refresh enabled · every 5 minutes.'
            } else $('#filterStatus').textContent = 'Auto-refresh disabled.'
        });
    }

        /* ===== Print: render charts at paper size, then swap in images ===== */
    const PRINT_SIZE = {
        efficiencyGauge: [240, 160], achievementGauge: [240, 160],
        dailyChart: [720, 300], rankingChart: [720, 470], heatmapChart: [720, null],
        stageChart: [360, 240], profitChart: [360, 240], floorChart: [360, 240],
        buyerChart: [360, 240], hourlyChart: [360, 190]
    };

    function snapshotCharts() {
        Object.entries(charts).forEach(([id, c]) => {
            const el = c.getDom();
            if (el.classList.contains('has-snapshot')) return;
            const [width, height] = PRINT_SIZE[id] || [720, 300];
            c.resize({ width, height: height || el.clientHeight, animation: { duration: 0 } });

            const img = new Image();
            img.className = 'print-snap';
            img.alt = '';
            img.src = c.getDataURL({ pixelRatio: 2, backgroundColor: '#fff', excludeComponents: ['dataZoom'] });

            c.resize({ width: 'auto', height: 'auto' });
            el.appendChild(img);
            el.classList.add('has-snapshot');
        });
    }

    function clearSnapshots() {
        $$('.print-snap').forEach(img => img.remove());
        $$('.has-snapshot').forEach(el => el.classList.remove('has-snapshot'));
        resize();
    }

    async function printPage() {
        snapshotCharts();
        await Promise.all($$('.print-snap').map(img => img.decode().catch(() => {})));
        print();
    }

    function initPrint() {
        const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const p2 = n => String(n).padStart(2, '0');
        const nice = d => `${p2(d.getDate())}-${MON[d.getMonth()]}-${d.getFullYear()}`;
        const iso = d => `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
        const val = id => { const e = $('#' + id); return e ?.tomselect ? e.tomselect.getValue() : (e ?.value || '') };

        function fill() {
            const f = $('#dateFrom')._flatpickr ?.selectedDates[0] || new Date(2026, 9, 1);
            const t = $('#dateTo')._flatpickr ?.selectedDates[0] || new Date();
            const days = Math.max(1, Math.round((t - f) / 864e5) + 1),
                now = new Date();
            $('#phRange').textContent = `${nice(f)} → ${nice(t)} · ${days} days`;
            $('#phPrinted').textContent = `Printed ${nice(now)} ${p2(now.getHours())}:${p2(now.getMinutes())}`;
            const user = $('.user-text b') ?.textContent || 'System Administrator';
            $('#phUser').textContent = 'by ' + user;
            const parts = ['from: ' + iso(f), 'to: ' + iso(t)];
            [
                ['factory', 'factoryFilter'],
                ['floor', 'floorFilter'],
                ['line', 'lineFilter'],
                ['shift', 'shiftFilter']
            ].forEach(([n, id]) => { const v = val(id); if (v && !/^all/i.test(v)) parts.push(n + ': ' + v) });
            $('#phFilter').textContent = 'Filter: ' + parts.join(' · ');
        }
        addEventListener('beforeprint', () => {
            fill();
            snapshotCharts();
        });
        addEventListener('afterprint', clearSnapshots);
        fill();
    }

    function updateHero() {
        const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const p2 = n => String(n).padStart(2, '0');
        const short = d => `${p2(d.getDate())}-${MON[d.getMonth()]}`;
        const full = d => `${short(d)}-${d.getFullYear()}`;
        const from = $('#dateFrom')._flatpickr?.selectedDates[0];
        const to = $('#dateTo')._flatpickr?.selectedDates[0];
        if (!from || !to || from > to) return;

        const days = Math.round((to - from) / 864e5) + 1;
        const prevTo = new Date(from);
        prevTo.setDate(prevTo.getDate() - 1);
        const prevFrom = new Date(prevTo);
        prevFrom.setDate(prevFrom.getDate() - days + 1);

        const pick = (id, all) => {
            const e = $('#' + id);
            const v = e?.tomselect ? e.tomselect.getValue() : e?.value;
            return !v || /^all/i.test(v) ? all : v;
        };
        const chips = [
            pick('factoryFilter', ''),
            pick('floorFilter', 'All floors'),
            pick('lineFilter', 'All lines'),
            pick('shiftFilter', '')
        ].filter(Boolean);

        $('.welcome-strip h2').innerHTML = `<time>${full(from)}</time> <span>→</span> <time>${full(to)}</time>`;
        $('.welcome-strip .chip-row').innerHTML =
            chips.map(c => `<span class="chip">${c}</span>`).join('') +
            `<span class="chip chip-soft">vs ${short(prevFrom)} — ${short(prevTo)}</span>`;
        $('#pageSub').textContent = `${full(from)} → ${full(to)} · ${days} ${days > 1 ? 'days' : 'day'} selected`;
    }

    /* ===== Filter state: keep, restore, clear ===== */
    const FILTER_KEY = 'st-erp-filters';
    const FILTER_IDS = ['factoryFilter', 'floorFilter', 'lineFilter', 'shiftFilter'];
    // default state: when filters equal this, the "Filter kept · Clear" chip stays hidden
    const FILTER_DEFAULT = {
        from: '10/01/2026',
        to: '12/20/2026',
        factoryFilter: 'All Factories',
        floorFilter: 'All floors',
        lineFilter: 'All lines',
        shiftFilter: 'All shifts'
    };

    function readFilters() {
        const val = id => {
            const e = $('#' + id);
            return e?.tomselect ? e.tomselect.getValue() : (e?.value || '');
        };
        const s = { from: val('dateFrom'), to: val('dateTo') };
        FILTER_IDS.forEach(id => { s[id] = val(id); });
        return s;
    }

    function isFiltered(s = readFilters()) {
        return Object.keys(FILTER_DEFAULT).some(k => s[k] !== FILTER_DEFAULT[k]);
    }

    // show the chip only when a filter differs from default
    function syncFilterKept() {
        const chip = $('.filter-kept');
        if (chip) chip.hidden = !isFiltered();
    }

    function saveFilters() {
        try {
            if (isFiltered()) localStorage.setItem(FILTER_KEY, JSON.stringify(readFilters()));
            else localStorage.removeItem(FILTER_KEY);
        } catch (e) {}
    }

    // bring back the kept filters after a page reload
    function restoreFilters() {
        let s = null;
        try { s = JSON.parse(localStorage.getItem(FILTER_KEY) || 'null'); } catch (e) {}
        if (!s || typeof s !== 'object') return;
        $('#dateFrom')._flatpickr?.setDate(s.from || FILTER_DEFAULT.from, false);
        $('#dateTo')._flatpickr?.setDate(s.to || FILTER_DEFAULT.to, false);
        FILTER_IDS.forEach(id => {
            const e = $('#' + id);
            if (!e || s[id] == null) return;
            if (e.tomselect) e.tomselect.setValue(s[id], true);
            else e.value = s[id];
        });
    }

    function applyFilters() {
        const from = $('#dateFrom')._flatpickr?.selectedDates[0];
        const to = $('#dateTo')._flatpickr?.selectedDates[0];
        if (from && to && from > to) {
            $('#filterStatus').textContent = '"From" date is after "To" date. Please correct it and press Apply.';
            return;
        }
        updateHero();
        saveFilters();
        syncFilterKept();
        $('#filterStatus').textContent = isFiltered()
            ? 'Filters applied and kept · KPI values are demo data until API integration.'
            : 'Showing production data for all factories, floors and lines.';
        $$('.range-pill').forEach(b => b.classList.remove('active'));
    }

    function clearFilters() {
        FILTER_IDS.forEach(id => {
            const e = $('#' + id);
            if (e?.tomselect) e.tomselect.setValue(FILTER_DEFAULT[id], true);
            else if (e) e.value = FILTER_DEFAULT[id];
        });
        $('#dateFrom')._flatpickr?.setDate(FILTER_DEFAULT.from, false);
        $('#dateTo')._flatpickr?.setDate(FILTER_DEFAULT.to, false);
        $$('.range-pill').forEach(b => b.classList.remove('active'));
        try { localStorage.removeItem(FILTER_KEY); } catch (e) {}
        updateHero();
        syncFilterKept();
        $('#filterStatus').textContent = 'Filters cleared. Showing production data for all factories, floors and lines.';
    }

    function closeMobile() {
        sidebar.classList.remove('mobile-open');
        backdrop.classList.remove('show');
        body.classList.remove('menu-open')
    }

    function markCurrentPage() {
        const file = location.pathname.split('/').pop();
        const link = $$('.sub-link').find(a => a.getAttribute('href').split('/').pop() === file);
        if (!link) return;
        const section = link.closest('.nav-module');
        $$('.module-link').forEach(a => a.classList.remove('active'));
        section.classList.add('open');
        $('.module-toggle', section).setAttribute('aria-expanded', 'true');
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
        link.scrollIntoView({ block: 'center' })
    }

    function openModule(module, page) {
        $('#pageSub').textContent = 'Module workspace · ' + module;
        $$('.sub-link').forEach(a => a.classList.toggle('active', a.dataset.page === page));
        $$('.nav-link').forEach(a => a.classList.remove('active'));
        dashboardSections.forEach(e => e.classList.add('d-none'));
        $('#moduleWorkspace').classList.remove('d-none');
        $('#pageTitle').textContent = page || module;
        $('#workspaceModule').textContent = module;
        $('#workspaceTitle').textContent = page || module;
        $('#tableTitle').textContent = (page || module) + ' · Records';
        if (innerWidth < 992) closeMobile();
        scrollTo({ top: 0, behavior: 'smooth' })
    }

    function showDashboard() {
        updateHero();
        $('#moduleWorkspace').classList.add('d-none');
        dashboardSections.forEach(e => e.classList.remove('d-none'));
        $('#pageTitle').textContent = 'Production Command Center';
        $$('.sub-link').forEach(a => a.classList.remove('active'));
        $$('.module-toggle').forEach(a => a.classList.remove('active'));
        $$('.module-link').forEach(a => a.classList.toggle('active', a.dataset.module === 'Dashboard'));
        scrollTo({ top: 0, behavior: 'smooth' })
    }

    function exportExcel() {
        if (!window.XLSX) { print(); return }
        const rows = [
            ['Metric', 'Value'], ...$$('.kpi-card').map(c => [$('.kpi-head span', c).textContent, $('.kpi-value', c).textContent]), [],
            ['Pipeline Stage', 'Output'], ...$$('.pipeline-step').map(c => [$('.step-label', c).textContent, $('strong', c).textContent])
        ];
        const ws = XLSX.utils.aoa_to_sheet(rows),
            wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Production Summary');
        XLSX.writeFile(wb, 'ST-ERP-Production-Summary.xlsx')
    }

    /* ===== Full screen (desktop-app mode) ===== */
    function initFullscreen() {
        const btn = $('#fullscreenBtn');
        if (!btn) return;

        const root = document.documentElement;
        const request = root.requestFullscreen || root.webkitRequestFullscreen;
        const exit = document.exitFullscreen || document.webkitExitFullscreen;

        // Browser does not support it (e.g. iPhone Safari): hide the button
        if (!request || !exit) {
            btn.hidden = true;
            return;
        }

        const icon = $('i', btn);
        const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

        // small hint toast
        const toast = document.createElement('div');
        toast.className = 'fs-toast';
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.innerHTML = '<i class="fa-solid fa-compress"></i><span>Full screen on · press <kbd>Esc</kbd> to exit</span>';
        document.body.appendChild(toast);
        let toastTimer;

        const flash = () => {
            clearTimeout(toastTimer);
            toast.classList.add('show');
            toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
        };

        const sync = () => {
            const on = isFull();
            const label = on ? 'Exit full screen' : 'Enter full screen';
            body.classList.toggle('is-fullscreen', on);
            icon.className = on ? 'fa-solid fa-compress' : 'fa-solid fa-expand';
            btn.title = label;
            btn.setAttribute('aria-label', label);
            btn.setAttribute('aria-pressed', String(on));
            if (on) flash();
            else toast.classList.remove('show');
            // charts must re-fit after the viewport changes
            setTimeout(resize, 150);
            setTimeout(resize, 450);
        };

        const toggle = () => {
            try {
                const p = isFull() ? exit.call(document) : request.call(root, { navigationUI: 'hide' });
                if (p && p.catch) p.catch(() => {});
            } catch (err) { /* blocked by browser policy */ }
        };

        btn.addEventListener('click', toggle);
        document.addEventListener('fullscreenchange', sync);
        document.addEventListener('webkitfullscreenchange', sync);

        // F11 uses the same mode, so the icon always stays in sync
        addEventListener('keydown', e => {
            if (e.key === 'F11') {
                e.preventDefault();
                toggle();
            }
        });

        sync();
    }

    /* ===== Sidebar icons: smart, meaningful icons by page name ===== */
    function initNavIcons() {
        const GROUP = {
            'Planning': 'fa-calendar-check',
            'Cutting': 'fa-scissors',
            'Merchandising': 'fa-shirt',
            'Sample & Setup': 'fa-flask',
            'Material Procurement': 'fa-cart-shopping',
            'Audit': 'fa-shield-halved',
            'Management & MIS': 'fa-chart-pie',
            'Accounts': 'fa-calculator',
            'Commercial': 'fa-ship',
            'Store': 'fa-warehouse',
            'Quality': 'fa-award',
            'HR & Payroll': 'fa-users',
            'Gate Pass': 'fa-door-open',
            'Data Entry': 'fa-keyboard',
            'Registers': 'fa-book',
            'Reports': 'fa-chart-column',
            'Efficiency': 'fa-gauge-high',
            'IE & SAM': 'fa-stopwatch',
            'Master Data Setup': 'fa-database',
            'Merchandising Masters': 'fa-layer-group',
            'Admin Panel': 'fa-user-shield'
        };

        // first match wins, so keep specific rules above general ones
        const RULES = [
            /* gate pass */
            [/gate scan/, 'fa-barcode'],
            [/goods out/, 'fa-right-from-bracket'],
            [/gate pass receive/, 'fa-right-to-bracket'],
            [/gate pass type/, 'fa-tags'],
            [/returnable|overdue/, 'fa-hourglass-half'],
            [/gate pass register/, 'fa-id-card'],
            /* approvals */
            [/buyer approval/, 'fa-thumbs-up'],
            [/approval limit/, 'fa-user-lock'],
            [/approval step/, 'fa-list-check'],
            [/approv/, 'fa-circle-check'],
            /* checks, alerts, admin */
            [/match|\bvs\b|reconcil/, 'fa-code-compare'],
            [/shipment alert/, 'fa-bell'],
            [/exception/, 'fa-triangle-exclamation'],
            [/negative stock/, 'fa-circle-minus'],
            [/mechanic/, 'fa-wrench'],
            [/data check/, 'fa-screwdriver-wrench'],
            [/formula/, 'fa-square-root-variable'],
            [/archive/, 'fa-box-archive'],
            [/backup/, 'fa-database'],
            [/audit/, 'fa-magnifying-glass'],
            [/roles/, 'fa-key'],
            [/^users$/, 'fa-users'],
            /* HR + IE */
            [/layout manpower/, 'fa-sitemap'],
            [/manpower|employee/, 'fa-people-group'],
            [/salary/, 'fa-money-bill-wave'],
            [/hr setup/, 'fa-user-gear'],
            [/skill/, 'fa-table-cells'],
            [/operator/, 'fa-user-check'],
            [/merchandiser|supervisor|local agent/, 'fa-user-tie'],
            [/ie home/, 'fa-house'],
            [/operation bulletin/, 'fa-list-ol'],
            [/smv|bulletin builder/, 'fa-pen-ruler'],
            [/critical/, 'fa-bolt'],
            [/thread/, 'fa-ruler-horizontal'],
            [/machine/, 'fa-gears'],
            [/capacity/, 'fa-gauge'],
            [/production study/, 'fa-stopwatch'],
            [/line ranking/, 'fa-ranking-star'],
            [/line-wise|sewing lines/, 'fa-grip-lines'],
            [/floors|floor-wise/, 'fa-layer-group'],
            [/efficiency/, 'fa-gauge-high'],
            [/dashboard|\bmis\b/, 'fa-chart-pie'],
            [/inspection/, 'fa-clipboard-check'],
            [/\btna\b/, 'fa-timeline'],
            [/register/, 'fa-table-list'],
            /* time */
            [/hourly|cpm|working hour/, 'fa-clock'],
            [/daily sample/, 'fa-calendar-day'],
            [/season year|yearly/, 'fa-calendar'],
            [/month|calendar|schedule/, 'fa-calendar-days'],
            /* finance */
            [/profit|loss|p\/l/, 'fa-chart-line'],
            [/cash flow/, 'fa-money-bill-transfer'],
            [/balance sheet/, 'fa-scale-balanced'],
            [/trial balance|ledger/, 'fa-book'],
            [/chart of accounts/, 'fa-folder-tree'],
            [/period/, 'fa-lock'],
            [/voucher/, 'fa-receipt'],
            [/payment advice|pay term/, 'fa-money-check-dollar'],
            [/opening balance/, 'fa-flag-checkered'],
            [/budget amend/, 'fa-file-pen'],
            [/budget/, 'fa-wallet'],
            [/target/, 'fa-bullseye'],
            [/payable/, 'fa-hand-holding-dollar'],
            [/currency/, 'fa-coins'],
            /* commercial + shipping */
            [/bank/, 'fa-building-columns'],
            [/lc file/, 'fa-file-circle-check'],
            [/export lc/, 'fa-file-contract'],
            [/export invoice/, 'fa-file-export'],
            [/export file/, 'fa-folder-open'],
            [/btb|bblc|back-to-back/, 'fa-link'],
            [/outstanding/, 'fa-circle-exclamation'],
            [/realisation/, 'fa-sack-dollar'],
            [/^shipment register$|shipment by store/, 'fa-truck-fast'],
            [/shipment/, 'fa-ship'],
            /* procurement + store */
            [/booking to receive/, 'fa-truck-ramp-box'],
            [/procurement board/, 'fa-table-columns'],
            [/material requirement/, 'fa-list-check'],
            [/supplier/, 'fa-store'],
            [/work order/, 'fa-clipboard-list'],
            [/purchase requisition/, 'fa-cart-plus'],
            [/purchase bill|service bill/, 'fa-file-invoice-dollar'],
            [/purchase return|return from floor|loan return/, 'fa-rotate-left'],
            [/loan/, 'fa-hand-holding-box'],
            [/history/, 'fa-clock-rotate-left'],
            [/delivery|challan/, 'fa-truck'],
            [/local document/, 'fa-file-lines'],
            [/desk/, 'fa-desktop'],
            [/\bpi\b/, 'fa-file-signature'],
            [/store transfer|inter-company/, 'fa-arrow-right-arrow-left'],
            [/stock adjust/, 'fa-sliders'],
            [/movement/, 'fa-right-left'],
            [/item conversion/, 'fa-arrows-rotate'],
            [/location/, 'fa-location-dot'],
            [/^stores$/, 'fa-warehouse'],
            [/^stock$|inventory control/, 'fa-boxes-stacked'],
            [/still to issue|waiting/, 'fa-hourglass-half'],
            [/^issue$/, 'fa-dolly'],
            [/\brate\b/, 'fa-money-bill-transfer'],
            [/sticker/, 'fa-tags'],
            [/receiv|mrr/, 'fa-box-open'],
            /* quality + reports */
            [/defect list/, 'fa-list-ul'],
            [/defect/, 'fa-bug'],
            [/aql/, 'fa-vial'],
            [/qc|quality/, 'fa-clipboard-check'],
            [/tech pack|measurement/, 'fa-compass-drafting'],
            [/report/, 'fa-chart-column'],
            [/summary/, 'fa-chart-pie'],
            [/buyer/, 'fa-handshake'],
            [/job/, 'fa-briefcase'],
            /* cutting */
            [/closing/, 'fa-door-closed'],
            [/print|embroidery/, 'fa-palette'],
            [/bundle card/, 'fa-id-badge'],
            [/bundle to line/, 'fa-route'],
            [/bundle/, 'fa-layer-group'],
            [/cut plan/, 'fa-diagram-project'],
            [/marker/, 'fa-ruler-combined'],
            [/remnant/, 'fa-recycle'],
            [/cut/, 'fa-scissors'],
            /* production data entry */
            [/finishing by size/, 'fa-ruler-combined'],
            [/finishing/, 'fa-check-double'],
            [/packing/, 'fa-box'],
            [/outsourcing/, 'fa-arrow-up-right-from-square'],
            [/order sheet/, 'fa-file-lines'],
            [/output/, 'fa-arrow-right-from-bracket'],
            [/input/, 'fa-arrow-right-to-bracket'],
            [/sewing|gmt/, 'fa-shirt'],
            [/default/, 'fa-sliders'],
            [/production/, 'fa-industry'],
            /* merchandising */
            [/order status/, 'fa-list-check'],
            [/order entry/, 'fa-file-circle-plus'],
            [/projection/, 'fa-arrow-trend-up'],
            [/order/, 'fa-clipboard-list'],
            [/quotation/, 'fa-file-invoice-dollar'],
            [/estimation/, 'fa-calculator'],
            [/country/, 'fa-earth-asia'],
            [/booking/, 'fa-bookmark'],
            [/requisition/, 'fa-clipboard-list'],
            [/status/, 'fa-list-check'],
            /* setup + masters */
            [/guide/, 'fa-book-open'],
            [/setting/, 'fa-gear'],
            [/setup/, 'fa-sliders'],
            [/item master/, 'fa-cubes'],
            [/master/, 'fa-database'],
            [/company/, 'fa-building'],
            [/season/, 'fa-sun'],
            [/a\/c holder/, 'fa-address-card'],
            [/pack type/, 'fa-box'],
            [/unit|uom/, 'fa-ruler'],
            [/wash/, 'fa-droplet'],
            [/item/, 'fa-cubes'],
            [/fabric/, 'fa-swatchbook'],
            [/accessor|acc\./, 'fa-tags'],
            [/sample/, 'fa-flask']
        ];

        // group headings
        $$('.nav-module').forEach(m => {
            const icon = $('.module-toggle > i:first-child', m);
            const name = GROUP[m.dataset.navModule];
            if (icon && name) {
                icon.className = 'fa-solid ' + name;
                icon.setAttribute('aria-hidden', 'true');
            }
        });

        // sub menu pages
        $$('.sub-link').forEach(a => {
            const icon = $('.sub-icon i', a);
            if (!icon) return;
            const key = (a.dataset.page || a.textContent).trim().toLowerCase();
            const hit = RULES.find(r => r[0].test(key));
            if (hit) icon.className = 'fa-solid ' + hit[1]; // no match: keep old icon
        });
    }

        /* ===== Mobile bottom navigation ===== */
    function initBottomNav() {
        const nav = $('.bottom-nav');
        if (!nav) return;
        const item = name => $(`[data-nav="${name}"]`, nav);

        const actions = {
            home: () => {
                closeMobile();
                const dash = $('.module-link[data-module="Dashboard"]');
                if ($('#moduleWorkspace') && dash) dash.click();
                else location.href = 'index.html';
            },
            search: () => $('#searchBtn').click(),
            login: () => $('#logoutBtn').click(),
            print: () => $('#printBtn').click(),
            excel: () => $('#exportBtn').click(),
            menu: () => $('#menuToggle').click()
        };

        nav.addEventListener('click', e => {
            const b = e.target.closest('button');
            if (b) actions[b.dataset.nav]?.();
        });

        // highlight follows what is open: menu, search or home
        const sync = () => {
            const menu = sidebar.classList.contains('mobile-open');
            const search = !$('#cmdk').hidden;
            item('menu').classList.toggle('active', menu);
            item('menu').setAttribute('aria-expanded', String(menu));
            item('search').classList.toggle('active', search);
            item('home').classList.toggle('active', !menu && !search);
        };
        const watch = new MutationObserver(sync);
        watch.observe(sidebar, { attributes: true, attributeFilter: ['class'] });
        watch.observe($('#cmdk'), { attributes: true, attributeFilter: ['hidden'] });

        $('#logoutBtn').addEventListener('click', () => {
            if (!confirm('Are you sure you want to logout?')) return;
            try {
                sessionStorage.removeItem('st-erp-demo-session');
            } catch (error) {
                console.error('Unable to clear demo session:', error);
            }
            location.href = 'login.html';
        });

        // scroll down = hide, scroll up = show
        let lastY = Math.max(scrollY, 0);
        addEventListener('scroll', () => {
            // clamp so the iPhone bounce at top/bottom does not flicker the bar
            const max = Math.max(document.documentElement.scrollHeight - innerHeight, 0);
            const y = Math.min(Math.max(scrollY, 0), max);
            const diff = y - lastY;

            if (y < 20) nav.classList.remove('is-hidden');
            else if (Math.abs(diff) < 6) return; // ignore tiny finger shakes
            else nav.classList.toggle('is-hidden', diff > 0);

            lastY = y;
        }, { passive: true });

        // keyboard users: show the bar when it receives focus
        nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
    }

    function bind() {
        const menuBtn = $('#menuToggle');
        try { if (localStorage.getItem('st-sidebar-hidden') === '1') body.classList.add('sidebar-hidden') } catch (e) {}
        menuBtn.setAttribute('aria-expanded', String(!body.classList.contains('sidebar-hidden')));
        menuBtn.addEventListener('click', () => {
            if (innerWidth < 992) {
                const isOpen = sidebar.classList.toggle('mobile-open');
                backdrop.classList.toggle('show', isOpen);
                body.classList.toggle('menu-open', isOpen)
            } else {
                const hidden = body.classList.toggle('sidebar-hidden');
                menuBtn.setAttribute('aria-expanded', String(!hidden));
                try { localStorage.setItem('st-sidebar-hidden', hidden ? '1' : '0') } catch (e) {}
                setTimeout(resize, 300)
            }
        });
        $('#sidebarClose').addEventListener('click', closeMobile);
        backdrop.addEventListener('click', closeMobile);
        $('#sidebarCollapse').addEventListener('click', () => {
            body.classList.toggle('sidebar-collapsed');
            setTimeout(resize, 280)
        });
        $$('.module-toggle').forEach(btn => btn.addEventListener('click', () => {
            const section = btn.closest('.nav-module');
            const collapsed = body.classList.contains('sidebar-collapsed');
            if (collapsed) body.classList.remove('sidebar-collapsed');
            const was = !collapsed && section.classList.contains('open');
            // Keep only one module submenu expanded at a time.
            $$('.nav-module').forEach(m => {
                m.classList.remove('open');
                $('.module-toggle', m).setAttribute('aria-expanded', 'false');
            });
            if (!was) {
                section.classList.add('open');
                btn.setAttribute('aria-expanded', 'true');
            }
            $$('.module-toggle').forEach(a => a.classList.toggle('active', a === btn && !was));
        }));
        $$('.module-link').forEach(a => a.addEventListener('click', e => {
            if (a.dataset.module === 'Dashboard') {
                e.preventDefault();
                showDashboard();
                $$('.nav-module').forEach(m => {
                    m.classList.remove('open');
                    $('.module-toggle', m).setAttribute('aria-expanded', 'false');
                    $('.module-toggle', m).classList.remove('active');
                });
                if (innerWidth < 992) closeMobile();
            }
        }));
        $('#backDashboard').addEventListener('click', showDashboard);
        $('#applyFilters').addEventListener('click', applyFilters);
        $('#clearFilters').addEventListener('click', clearFilters);
        $$('.range-pill').forEach(b => b.addEventListener('click', () => {
            const now = new Date();
            const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
            const day = (n = 0) => new Date(y, m, d - n);
            const ranges = {
                'Today': [day(), day()],
                'Yesterday': [day(1), day(1)],
                '7D': [day(6), day()],
                '30D': [day(29), day()],
                'MTD': [new Date(y, m, 1), day()],
                'Last month': [new Date(y, m - 1, 1), new Date(y, m, 0)]
            };
            const [from, to] = ranges[b.dataset.range];
            $('#dateFrom')._flatpickr?.setDate(from, true);
            $('#dateTo')._flatpickr?.setDate(to, true);
            applyFilters();
            b.classList.add('active');
        }));
        const sideThemes = $('.theme-picker').cloneNode(true);
        sideThemes.classList.add('side-themes');
        sidebar.appendChild(sideThemes);
        const setTheme = name => {
            body.dataset.theme = name;
            initSparklines();
            $$('[data-theme-choice]').forEach(x => {
                const on = x.dataset.themeChoice === name;
                x.classList.toggle('active', on);
                x.setAttribute('aria-pressed', String(on))
            })
        };
        $$('[data-theme-choice]').forEach(b => b.addEventListener('click', () => {
            setTheme(b.dataset.themeChoice);
            try { localStorage.setItem('st-theme', b.dataset.themeChoice) } catch (e) {}
        }));
        let savedTheme;
        try { savedTheme = localStorage.getItem('st-theme') } catch (e) {}
        const known = $(`[data-theme-choice="${savedTheme}"]`);
        setTheme(known ? savedTheme : 'indigo');
        $$('.mini-tabs button').forEach(b => b.addEventListener('click', () => {
            $$('.mini-tabs button').forEach(x => x.classList.toggle('active', x === b));
            stageMode = b.dataset.stage;
            charts.stageChart ?.setOption(stageOption(stageMode))
        }));
        $('#printBtn').addEventListener('click', printPage);
        $('#exportBtn').addEventListener('click', exportExcel);
        $('#workspaceExport').addEventListener('click', exportExcel);
        $('#newRecord').addEventListener('click', () => alert('Demo UI only. Connect this action to your create-record API/modal.'));
        $('#tableSearch').addEventListener('input', e => { $$('#workspaceRows tr').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(e.target.value.toLowerCase())) });
        addEventListener('resize', () => {
            if (innerWidth >= 992) closeMobile();
            resize()
        });
    }
    document.addEventListener('DOMContentLoaded', () => {
        initNavIcons();
        initDates();
        restoreFilters();
        initSparklines();
        initCharts();
        bind();
        showDashboard();
        syncFilterKept();
        markCurrentPage();
        addEventListener('keydown', e => { if (e.key === 'Escape') closeMobile() });
        initExtras();
        initBottomNav();
        initPrint();
        initFullscreen();
        addEventListener('load', () => setTimeout(resize, 150));
        const tick = () => $('#liveClock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        tick();
        setInterval(tick, 15000)
    });
})();