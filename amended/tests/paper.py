"""Draw small policy PDFs that look like the real ones: running header, bold
numbered headings, indented lists, ruled tables, a change log."""

from __future__ import annotations

import pymupdf

LEFT = {"h": 72, "p": 108, "a": 126, "1": 144, "A": 162}


class Paper:
    def __init__(self, date: str = "January 1, 2020", size: tuple[int, int] = (612, 792)):
        self.doc = pymupdf.open()
        self.date = date
        self.size = size
        self.new_page()
        self.write("1.0 Description of the Procedure" + "." * 40 + " 1")
        self.new_page()

    def new_page(self):
        self.page = self.doc.new_page(width=self.size[0], height=self.size[1])
        for y, text in ((48, "NC Medicaid"),
                        (62, "Test Policy        Clinical Coverage Policy No: 99Z"),
                        (76, f"Amended Date: {self.date}")):
            self.page.insert_text((72, y), text, fontsize=11, fontname="hebo")
        self.y = 110
        return self

    def write(self, text, x=108, bold=False, size=11, gap=13):
        self.page.insert_text((x, self.y), text, fontsize=size,
                              fontname="hebo" if bold else "helv")
        self.y += gap
        return self

    def heading(self, text, wrap=""):
        self.y += 10
        self.write(text, 72, bold=True)
        if wrap:
            self.write(wrap, 100, bold=True)
        self.y += 6
        return self

    def text(self, *lines):
        for line in lines:
            self.write(line)
        self.y += 8
        return self

    def item(self, marker, *lines, depth=0):
        x = 126 + 18 * depth
        self.write(f"{marker}. {lines[0]}", x)
        for line in lines[1:]:
            self.write(line, x + 14)
        self.y += 3
        return self

    def table(self, rows, widths):
        self.y += 4
        top, height = self.y, 18
        xs = [90]
        for width in widths:
            xs.append(xs[-1] + width)
        for i in range(len(rows) + 1):
            self.page.draw_line((xs[0], top + i * height), (xs[-1], top + i * height))
        for x in xs:
            self.page.draw_line((x, top), (x, top + len(rows) * height))
        for i, row in enumerate(rows):
            for x, cell in zip(xs, row):
                self.page.insert_text((x + 4, top + i * height + 12), cell, fontsize=9)
        self.y = top + len(rows) * height + 22
        return self

    def log(self, rows):
        self.heading("8.0 Policy Implementation and History")
        self.table([("Date", "Section or Subsection Amended", "Change"), *rows], (70, 160, 230))
        return self

    def save(self, path):
        self.doc.save(path)
        return path
