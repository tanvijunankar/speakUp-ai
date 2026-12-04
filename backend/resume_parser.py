"""
resume_parser.py
Extracts, normalizes, and validates text from uploaded PDF and DOCX resume files.
Supports secure parsing and robust error handling for unreadable, corrupted, or empty files.
"""

import os
import re
from typing import Union, BinaryIO

# PDF parsing
try:
    from pypdf import PdfReader
    from pypdf.errors import PdfReadError
except ImportError:
    PdfReader = None
    PdfReadError = Exception

# DOCX parsing
try:
    import docx
    from docx.opc.exceptions import PackageNotFoundError
except ImportError:
    docx = None
    PackageNotFoundError = Exception


ALLOWED_EXTENSIONS = {"pdf", "docx"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
MIN_TEXT_LENGTH = 50               # Minimum readable characters required


class ResumeParserException(Exception):
    """Base exception for resume parsing errors."""
    pass


class UnsupportedFormatError(ResumeParserException):
    """Raised when the uploaded file is not a supported format."""
    pass


class FileSizeExceededError(ResumeParserException):
    """Raised when the uploaded file exceeds the allowed size limit."""
    pass


class EmptyResumeError(ResumeParserException):
    """Raised when the uploaded resume has no readable text or is empty."""
    pass


class CorruptedFileError(ResumeParserException):
    """Raised when the uploaded file is corrupted or unreadable."""
    pass


def validate_file_metadata(filename: str, file_size: int = None):
    """Validate filename extension and file size."""
    if not filename or "." not in filename:
        raise UnsupportedFormatError("Invalid filename. Please upload a valid .pdf or .docx file.")

    ext = filename.rsplit(".", 1)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise UnsupportedFormatError(
            f"Unsupported file format (.{ext}). Only PDF (.pdf) and Word documents (.docx) are supported."
        )

    if file_size is not None and file_size > MAX_FILE_SIZE:
        max_mb = MAX_FILE_SIZE // (1024 * 1024)
        raise FileSizeExceededError(f"File size exceeds the {max_mb}MB limit. Please upload a smaller file.")


def clean_and_normalize_text(raw_text: str) -> str:
    """Normalize extracted resume text by removing redundant whitespace,
    non-printable characters, and fixing line breaks."""
    if not raw_text:
        return ""

    # Replace null bytes and common unicode spaces
    text = raw_text.replace("\x00", "").replace("\xa0", " ").replace("\r\n", "\n").replace("\r", "\n")

    # Clean up whitespace on individual lines
    lines = []
    for line in text.split("\n"):
        cleaned_line = re.sub(r"[ \t]+", " ", line).strip()
        lines.append(cleaned_line)

    # Join lines and collapse multiple consecutive blank lines
    normalized = "\n".join(lines)
    normalized = re.sub(r"\n{3,}", "\n\n", normalized).strip()

    return normalized


def extract_text_from_pdf(file_input: Union[str, BinaryIO]) -> str:
    """Extract text from a PDF document using pypdf."""
    if PdfReader is None:
        raise ResumeParserException("pypdf is not installed. Please install pypdf to parse PDF files.")

    try:
        reader = PdfReader(file_input)
        if len(reader.pages) == 0:
            raise EmptyResumeError("The PDF document contains no pages.")

        extracted_pages = []
        for idx, page in enumerate(reader.pages):
            page_text = page.extract_text()
            if page_text:
                extracted_pages.append(page_text)

        full_text = "\n\n".join(extracted_pages)
        return clean_and_normalize_text(full_text)

    except (PdfReadError, ValueError, KeyError) as e:
        raise CorruptedFileError(f"Unable to read PDF file. The file may be corrupted or encrypted: {str(e)}")
    except Exception as e:
        if isinstance(e, ResumeParserException):
            raise
        raise CorruptedFileError(f"Failed to process PDF document: {str(e)}")


def extract_text_from_docx(file_input: Union[str, BinaryIO]) -> str:
    """Extract text from a DOCX document using python-docx, including paragraphs and tables."""
    if docx is None:
        raise ResumeParserException("python-docx is not installed. Please install python-docx to parse DOCX files.")

    try:
        doc = docx.Document(file_input)
        extracted_chunks = []

        # Extract text from paragraphs
        for para in doc.paragraphs:
            text = para.text.strip()
            if text:
                extracted_chunks.append(text)

        # Resumes often contain skills, education, or projects inside tables
        for table in doc.tables:
            for row in table.rows:
                row_texts = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if row_texts:
                    # Deduplicate adjacent identical cells from merged cells
                    unique_cells = []
                    for cell_text in row_texts:
                        if not unique_cells or cell_text != unique_cells[-1]:
                            unique_cells.append(cell_text)
                    extracted_chunks.append(" | ".join(unique_cells))

        full_text = "\n".join(extracted_chunks)
        return clean_and_normalize_text(full_text)

    except (PackageNotFoundError, ValueError, KeyError) as e:
        raise CorruptedFileError(f"Unable to read DOCX file. The document may be corrupted or invalid: {str(e)}")
    except Exception as e:
        if isinstance(e, ResumeParserException):
            raise
        raise CorruptedFileError(f"Failed to process DOCX document: {str(e)}")


def parse_resume(file_input: Union[str, BinaryIO], filename: str, file_size: int = None) -> str:
    """Main entrypoint to parse an uploaded resume (PDF or DOCX).
    Returns normalized clean text or raises an appropriate ResumeParserException."""
    validate_file_metadata(filename, file_size)

    ext = filename.rsplit(".", 1)[1].lower()

    if ext == "pdf":
        clean_text = extract_text_from_pdf(file_input)
    elif ext == "docx":
        clean_text = extract_text_from_docx(file_input)
    else:
        raise UnsupportedFormatError(f"Unsupported format: .{ext}")

    # Check if text is meaningful (not empty or just punctuation/scanned image without text)
    alphanumeric_chars = len(re.sub(r"[^a-zA-Z0-9]", "", clean_text))
    if alphanumeric_chars < MIN_TEXT_LENGTH:
        raise EmptyResumeError(
            "The uploaded document contains no readable text or is too short. "
            "If your resume is a scanned image, please upload a text-based PDF or DOCX file."
        )

    return clean_text
