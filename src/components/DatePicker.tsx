"use client";

import React from "react";
import { format, parseISO } from "date-fns";
import Datepicker, { type DateValueType } from "react-tailwindcss-datepicker";
import { useFormikContext } from "formik";
import useIsMobile from "@/utils/useIsMobile";

interface FormValues {
  city: string;
  startDate: string;
  endDate: string;
}

const toDate = (day: string) => (day ? parseISO(day) : null);
const toDay = (date?: Date | null) => (date ? format(date, "yyyy-MM-dd") : "");

export default function DatePicker() {
  const { values, setValues } = useFormikContext<FormValues>();
  const isMobile = useIsMobile();

  const handleValueChange = (range: DateValueType) => {
    setValues({
      ...values,
      startDate: toDay(range?.startDate),
      endDate: toDay(range?.endDate),
    });
  };

  return (
    <Datepicker
      value={{
        startDate: toDate(values.startDate),
        endDate: toDate(values.endDate),
      }}
      onChange={handleValueChange}
      // Keeps the keyboard from covering the dates.
      readOnly={isMobile}
    />
  );
}
