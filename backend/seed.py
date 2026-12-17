"""Run once: python seed.py  -> embeds the question bank into Supabase."""
import os
from dotenv import load_dotenv
from google import genai
from supabase import create_client
load_dotenv()
g = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_KEY"])

QUESTIONS = [
 ("basics", 1, "What is the difference between a list and a tuple in Python?",
  "Lists are mutable, tuples immutable; tuples are hashable if contents are, usable as dict keys; tuples slightly faster/lighter; lists for homogeneous growing data, tuples for fixed records."),
 ("basics", 1, "How does Python handle mutable default arguments, and why is it a gotcha?",
  "Defaults are evaluated once at function definition, so a mutable default is shared across calls. Fix: use None and create inside the function."),
 ("oop", 2, "Explain decorators. How would you write one that preserves function metadata?",
  "A decorator is a callable taking a function and returning a function; closure wrapper; use functools.wraps to keep __name__/__doc__; mention args/kwargs passthrough and decorators with arguments."),
 ("internals", 2, "What is the GIL and how does it affect multithreading vs multiprocessing?",
  "Global Interpreter Lock lets one thread run Python bytecode at a time; hurts CPU-bound threads; I/O-bound threads fine; use multiprocessing or native extensions for CPU-bound; asyncio for I/O concurrency."),
 ("async", 2, "How does asyncio differ from threading, and when would you use each?",
  "asyncio is single-threaded cooperative multitasking with an event loop and await points; threads are preemptive; asyncio scales for many I/O tasks; blocking calls stall the loop; threads for blocking libraries."),
 ("data-structures", 2, "How do Python dictionaries work internally, and what is the lookup complexity?",
  "Hash table with open addressing; average O(1) lookup/insert, worst O(n) on collisions; keys must be hashable; insertion-ordered since 3.7; resizing on load factor."),
 ("internals", 3, "Explain Python's memory management and garbage collection.",
  "Reference counting plus a cyclic garbage collector with generations; reference cycles need GC; weakref; private heap, pymalloc arenas; __del__ caveats."),
 ("advanced", 3, "What are metaclasses and when would you actually use one?",
  "A class of a class; type is the default metaclass; used to customize class creation (registries, validation, ORMs); often replaceable by __init_subclass__ or class decorators."),
 ("testing", 2, "How do you test code that calls an external API?",
  "Mock/patch the client (unittest.mock, pytest monkeypatch), dependency injection, fixtures, recorded responses (VCR), separate integration tests, test failure/timeouts."),
 ("advanced", 3, "Explain generators and how yield from works. How do they save memory?",
  "Generators are lazy iterators with suspended frame state; produce values on demand; yield from delegates to a subgenerator and propagates send/throw; useful for pipelines and large streams."),
]

for topic, diff, q, ref in QUESTIONS:
    emb = g.models.embed_content(model="gemini-embedding-001", contents=q + "\n" + ref,
        config={"output_dimensionality": 768}).embeddings[0].values
    db.table("questions").insert({"topic": topic, "difficulty": diff, "question": q,
        "reference_answer": ref, "embedding": emb}).execute()
    print("seeded:", q[:50])
