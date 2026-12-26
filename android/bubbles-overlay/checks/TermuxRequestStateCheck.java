package org.quantaphi.bubbles;

public final class TermuxRequestStateCheck {
    private static void check(boolean value) {
        if (!value) throw new AssertionError();
    }

    public static void main(String[] args) {
        TermuxRequestState state = new TermuxRequestState();
        state.begin("one", "callback-one", 100);
        check(!state.accept("callback-one", 1));
        check(!state.approve("other", 1));
        check(state.approve("one", 2));
        check(!state.approve("one", 3));
        check(!state.accept("forged", 4));
        check(state.accept("callback-one", 5));
        check(!state.accept("callback-one", 6));

        state.begin("two", "callback-two", 100);
        state.clear();
        check(!state.approve("two", 10));
        check(!state.accept("callback-two", 10));
        state.begin("three", "callback-three", 100);
        check(!state.approve("three", 100));
        check(!state.accept("callback-three", 100));

        state.begin("four", "callback-four", 100);
        check(state.approve("four", 1));
        check(!state.accept("callback-four", 90001));
        state.begin("five", "callback-five", 100);
        check(state.approve("five", 2));
        check(!state.accept("callback-four", 3));
        check(state.accept("callback-five", 3));
    }
}
