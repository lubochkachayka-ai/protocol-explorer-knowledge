"""Build the offline data asset from the Markdown knowledge base."""
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parent
groups = ('access', 'delivery', 'infrastructure', 'web-media', 'services', 'security')
catalog = []
for group in groups:
    doc = (root / 'topics' / f'{group}.md').read_text()
    paragraphs = doc.split('\n\n')
    lessons = []
    for match in re.finditer(r'<a id="([^"]+)"></a>\n\n## (.+)\n\n(.+?)\n\n\*\*В демонстрации\.\*\* (.+?)\n\n\*\*Связанные уроки\.\*\* (.+)', doc):
        slug, title, summary, trace, links = match.groups()
        lessons.append(dict(id=slug, title=title, summary=summary, trace=trace,
                            related=re.findall(r'\[[^\]]+\]\([^#]*#([^)]+)\)', links)))
    catalog.append(dict(id=group, title=paragraphs[0][2:], intro=paragraphs[2], lessons=lessons))
scenarios = []
doc = (root / 'scenarios.md').read_text()
for section in doc.split('\n## ')[1:]:
    title, _, body = section.partition('\n')
    steps = re.findall(r'^\d+\. (.+)$', body, re.M)
    quiz = re.search(r'\*\*Вопрос для самопроверки\.\*\* (.+)', body).group(1)
    question, _, answer = quiz.partition('? ')
    scenarios.append(dict(title=title, steps=steps, question=question+'?', answer=answer))
assert sum(len(group['lessons']) for group in catalog) == 39
ids = {lesson['id'] for group in catalog for lesson in group['lessons']}
assert len(ids) == 39
assert all(set(lesson['related']) <= ids for group in catalog for lesson in group['lessons'])
(root/'docs'/'data.js').write_text('const atlas = '+json.dumps(dict(catalog=catalog, scenarios=scenarios), ensure_ascii=False)+';\n')
