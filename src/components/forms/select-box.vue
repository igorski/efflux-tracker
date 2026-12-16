/**
 * The MIT License (MIT)
 *
 * Igor Zinken 2021-2026 - https://www.igorski.nl
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of
 * this software and associated documentation files (the "Software"), to deal in
 * the Software without restriction, including without limitation the rights to
 * use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
 * the Software, and to permit persons to whom the Software is furnished to do so,
 * subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
 * FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
 * IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
 * CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
<template>
    <div class="select-box-wrapper">
        <vue-select
            :options="options"
            :searchable="searchable"
            :disabled="disabled"
            :clearable="false"
            :append-to-body="autoPosition"
            :calculate-position="withPopper"
            :class="{ 'select--narrow': narrow }"
            v-model="internalValue"
            class="select"
        >
            <template #option="{ value }">
                <slot name="option" :value="value"/>
            </template>
        </vue-select>
    </div>
</template>

<script lang="ts">
import { createPopper } from "@popperjs/core";
import { type PropType } from "vue";
import VueSelect from "vue-select";
import "vue-select/dist/vue-select.css";

type Option = {
    label: string;
    value: string | number;
};

export default {
    emits: [ "update:modelValue" ],
    props: {
        modelValue: {
            type: [ String, Number ],
            default: null,
        },
        options: {
            type: Array as PropType<Option[]>,
            default: () => ([]),
        },
        searchable: {
            type: Boolean,
            default: false,
        },
        disabled: {
            type: Boolean,
            default: false,
        },
        autoPosition: {
            type: Boolean,
            default: false,
        },
        narrow: {
            type: Boolean,
            default: false,
        },
    },
    components: {
        VueSelect,
    },
    computed: {
        internalValue: {
            get(): Option | undefined {
                return this.options.find(({ value }) => value === this.modelValue );
            },
            set({ value }: { value: string | number }): void {
                this.$emit( "update:modelValue", value );
            }
        },
    },
    methods: {
        withPopper( dropdownList, component, { width }): () => void {
            dropdownList.style.width = width;

            const popper = createPopper( component.$refs.toggle, dropdownList, {
                placement: "bottom",
                modifiers: [{
                    name: "offset",
                    options: {
                       offset: [ 0, -1 ],
                    },
                },
                {
                    name: "toggleClass",
                    enabled: true,
                    phase: "write",
                    fn({ state }) {
                        component.$el.classList.toggle( "drop-up", state.placement === "top" );
                    },
                }],
            });
            return (): void => {
                popper.destroy();
            }
        },
    }
};
</script>

<style lang="scss">
@use "@/styles/_colors";
@use "@/styles/_mixins";
@use "@/styles/_variables";
@use "@/styles/typography";

.select-box-wrapper {
    display: inline-block;
    @include typography.toolFont();
    min-width: 95px; // ensures default selection remains visible on list open
}

.v-select {
    height: #{variables.$spacing-large + variables.$spacing-xxsmall};
}

.vs__dropdown-toggle {
    border-radius: variables.$spacing-small;
    background-color: colors.$swatch-1;
    height: 100%;
}

.vs--disabled {
    .vs__dropdown-toggle {
        background-color: #222;
    }
    input,
    .vs__actions {
        display: none;
    }
}
.vs__open-indicator {
    fill: #222;
}

.vs--unsearchable .vs__search {
    // fixes weird vertical jump after selectbox open
    // by keeping it in the DOM, focus/blur/esc still work
    position: absolute;
}

.vs__selected {
    display: block;
    margin: 0 variables.$spacing-xsmall 0;
    font-size: 95%;
    @include mixins.truncate();
}

.vs__selected-options {
    @include mixins.truncate();
    align-items: end;
}

.vs__dropdown-menu {
    overflow-x: hidden;

    li {
        @include mixins.truncate();
        padding-left: variables.$spacing-small;
        padding-right: variables.$spacing-small;
    }
}

.select--narrow {
    .vs__dropdown-toggle {
        padding: 0;
    }

    .vs__selected-options {
        height: 22px;
    }

    .vs__selected {
        margin: variables.$spacing-xxsmall variables.$spacing-medium variables.$spacing-xsmall;
        padding: 0;
    }

    .vs__open-indicator {
        transform: scale(0.8);
    }
}
</style>
