package org.quantaphi.bubbles;

final class TermuxRequestState {
    private String id;
    private String callback;
    private long deadline;
    private boolean approved;

    void begin(String id, String callback, long deadline) {
        this.id = id;
        this.callback = callback;
        this.deadline = deadline;
        approved = false;
    }

    boolean approve(String id, long now) {
        if (this.id == null || !this.id.equals(id) || approved || now >= deadline) return false;
        approved = true;
        deadline = now + 90000L;
        return true;
    }

    boolean accept(String callback, long now) {
        if (!approved || this.callback == null || !this.callback.equals(callback) || now >= deadline) return false;
        clear();
        return true;
    }

    void clear() {
        id = null;
        callback = null;
        approved = false;
    }
}
