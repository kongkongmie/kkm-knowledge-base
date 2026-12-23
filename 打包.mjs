// 校验条目并生成 knowledge.json。推到 GitHub 后会自动跑，也可以本机跑：node 打包.mjs [--check]
// 版本号自动给：条目有变化才升，格式 年.月.日-序号。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const entryDir = path.join(here, '条目');
const jsonPath = path.join(here, 'knowledge.json');
const CATEGORIES = ['小手机', '蓝图预设', '副API与模型', '美化与皮肤', '出问题怎么办', '关于蓝图'];
const FIELDS = ['id', '标题', '分类', '关键词', '问法', '适用'];
const errors = [];

const read = file => fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function parse(file, folder) {
    const rel = path.relative(here, file).replace(/\\/g, '/');
    const fail = message => errors.push(`${rel}：${message}`);
    const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(read(file));
    if (!match) return fail('缺少开头的 --- 信息段');
    const meta = {};
    for (const line of match[1].split('\n')) {
        const pair = /^([^:：]+)[:：]\s*(.*)$/.exec(line);
        const key = pair?.[1].trim();
        if (!FIELDS.includes(key)) { fail(`认不出的行「${line}」`); continue; }
        if (Object.hasOwn(meta, key)) fail(`字段「${key}」写了两次`);
        meta[key] = pair[2].trim();
    }
    for (const key of FIELDS.filter(k => !['适用', '问法'].includes(k))) if (!meta[key]) fail(`缺字段「${key}」`);
    const id = meta.id ?? '';
    if (id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) fail('id 只能用小写英文、数字和连字符');
    if (id && id !== path.basename(file, '.md')) fail('文件名要和 id 一致');
    if (meta.分类 && !CATEGORIES.includes(meta.分类)) fail(`分类只能是：${CATEGORIES.join(' / ')}`);
    if (meta.分类 && meta.分类 !== folder) fail('分类要和所在文件夹一致');
    const keywords = (meta.关键词 ?? '').split(/[,，、]/).map(s => s.trim()).filter(Boolean);
    if (keywords.length < 6 || keywords.length > 15) fail(`关键词要 6–15 个，现在 ${keywords.length} 个`);
    if (new Set(keywords).size !== keywords.length) fail('关键词有重复');
    const aliases = (meta.问法 ?? '').split(/[,，、]/).map(s => s.trim()).filter(Boolean);
    if (aliases.length > 30 || [...keywords, ...aliases].some(s => s.length < 2)) fail('问法最多 30 个；关键词和问法每个至少两个字');
    const text = match[2].trim();
    const length = [...text.replace(/\s/g, '')].length;
    if (length < 60 || length > 900) fail(`正文要 60–900 字（不计空白），现在 ${length} 字`);
    // 扩展静态检查不许出现外网网址；本机路径和邮箱不能进包。
    if (/https?:\/\/|[A-Za-z]:\\|[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(`${meta.标题} ${keywords.join(' ')} ${aliases.join(' ')} ${text}`)) fail('不能写网址、本机路径或邮箱');
    return { id, title: meta.标题, category: meta.分类, keywords, ...(aliases.length ? { aliases } : {}), text, ...(meta.适用 ? { since: meta.适用 } : {}) };
}

const entries = [];
for (const folder of fs.readdirSync(entryDir, { withFileTypes: true }).sort((a, b) => byCode(a.name, b.name))) {
    if (!folder.isDirectory()) { errors.push(`条目/${folder.name}：条目要放在分类文件夹里`); continue; }
    for (const name of fs.readdirSync(path.join(entryDir, folder.name)).sort(byCode)) {
        if (!name.endsWith('.md')) { errors.push(`条目/${folder.name}/${name}：只能放 .md`); continue; }
        const entry = parse(path.join(entryDir, folder.name, name), folder.name);
        if (entry) entries.push(entry);
    }
}
entries.sort((a, b) => byCode(a.id, b.id));
entries.forEach((e, i) => { if (i && e.id === entries[i - 1].id) errors.push(`id 重复：${e.id}`); });

if (errors.length) {
    console.error(errors.join('\n'));
    console.error(`校验失败 ${errors.length} 项`);
    process.exit(1);
}

const old = fs.existsSync(jsonPath) ? JSON.parse(read(jsonPath)) : null;
const changed = JSON.stringify(old?.entries) !== JSON.stringify(entries);
const check = process.argv.includes('--check');
let version = old?.version;
if (changed && !check) {
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
    const [day, seq] = (version ?? '').split('-');
    const stamp = today.replaceAll('-', '.');
    version = `${stamp}-${day === stamp ? Number(seq) + 1 : 1}`;
    const pack = { kind: 'blueprint-live-knowledge', schema: 1, version, updated: today, entries };
    fs.writeFileSync(jsonPath, `${JSON.stringify(pack, null, 2)}\n`);
}
console.log(`${check ? '校验通过' : changed ? '已打包' : '没有变化'}：${entries.length} 条，版本 ${version ?? '未打包'}`);
for (const category of CATEGORIES) console.log(`  ${category} ${entries.filter(e => e.category === category).length}`);
