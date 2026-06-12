# State Matrix

Use this when designing or reviewing surfaces with permissions, async work, missing data, or user action.

## Default State Checklist

Consider only relevant states:

- unauthenticated;
- authenticated but not a member;
- invited member;
- admin or billing-exempt user;
- empty data;
- loading or pending;
- optimistic update pending;
- success;
- validation error;
- denied access;
- unavailable dependency;
- provider/system failure;
- stale/conflict state;
- mobile viewport;
- desktop viewport.

## For Each State

Record:

- what the user sees;
- what the user can do;
- what is intentionally hidden;
- why the state happened;
- what the next action is;
- what must be tested.

## Sensitive Data Rule

Denied and unauthenticated states should explain access without leaking private campaign material.

