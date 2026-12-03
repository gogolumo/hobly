"""Create a review copy; never overwrite the input or alter any financial table."""
from pathlib import Path
import json
import sys
from docx import Document
from docx.shared import Inches, Pt
from docx.oxml import OxmlElement
from docx.text.paragraph import Paragraph

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('/Users/bogdan_dron/Downloads/Hobly_Business_Plan_Group24.docx')
target = root / 'docs/business-plan/Hobly_Business_Plan_Prototype_Update.docx'
doc = Document(source)
tables_before = [[list(cell.text for cell in row.cells) for row in table.rows] for table in doc.tables]
sections = json.loads((root / 'docs/business-plan/sections.json').read_text())
figures = [
 ('home-desktop', 'Figure 1. Desktop Hobly home page, captured from the running local demo.'),
 ('home-mobile', 'Figure 2. Mobile Hobly home page at 390 × 844; Chromium emulation.'),
 ('discover', 'Figure 3. The Antwerp activity catalogue with fictional demo experiences.'),
 ('first-try-card', 'Figure 4. Activity details and session selection; the preparation checklist continues below.'),
 ('bundle-builder', 'Figure 5. Discovery Bundle Builder for choosing three different hobbies and dates.'),
 ('crews', 'Figure 6. The adult-only Crews catalogue with illustrative demo communities.'),
]

def insert_after(anchor, text='', style='Normal'):
    element = OxmlElement('w:p')
    anchor._p.addnext(element)
    paragraph = Paragraph(element, anchor._parent)
    paragraph.style = style
    if text:
        run = paragraph.add_run(text)
        run.font.name = 'Times New Roman'
        run.font.size = Pt(10 if style == 'Caption' else 12)
        run.italic = False
    return paragraph

for title, paragraphs in sections.items():
    heading = next(p for p in doc.paragraphs if p.text == title)
    following = heading._p.getnext()
    # Keep every table, including the commercial-stage table in section 7.2.
    while following is not None:
        successor = following.getnext()
        if following.tag.endswith('}p'):
            p = Paragraph(following, heading._parent)
            if p.style.name.startswith('Heading'):
                break
            following.getparent().remove(following)
        following = successor
    last = heading
    for text in paragraphs:
        last = insert_after(last, text)
    if title.startswith('3.3'):
        for name, caption in figures:
            last = insert_after(last)
            last.paragraph_format.keep_with_next = True
            width = Inches(2.6 if name == 'home-mobile' else 5.8)
            last.add_run().add_picture(str(root / f'docs/business-plan/figures/{name}.png'), width=width)
            last = insert_after(last, caption, 'Caption')
            last.paragraph_format.keep_with_next = False

doc.save(target)
reopened = Document(target)
tables_after = [[list(cell.text for cell in row.cells) for row in table.rows] for table in reopened.tables]
assert tables_before == tables_after, 'A table changed; do not use the generated copy.'
print(f'Saved {target}')
print(f'Preserved all {len(tables_before)} original tables and left the source document untouched.')
