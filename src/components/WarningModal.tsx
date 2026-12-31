"use client";

import { Button, Modal } from "flowbite-react";
import React, { useState } from "react";
import useIsMobile from "@/utils/useIsMobile";

export default function WarningModal() {
  const [openModal, setOpenModal] = useState(true);
  const isMobile = useIsMobile();
  const close = () => {
    setOpenModal(false);
  };
  return (
    <Modal show={openModal} onClose={close} position="center">
      <Modal.Header>Friendly Reminder</Modal.Header>
      <Modal.Body>
        <div className="space-y-6">
          <p className="text-base leading-relaxed text-gray-500 dark:text-gray-400">
            If nobody has used this site for a while, the first login can take a
            few extra seconds while the server starts.
          </p>
          {isMobile && (
            <p className="text-base leading-relaxed text-gray-500 dark:text-gray-400">
              For the best experience, we recommend using the desktop version of
              our website. Enjoy enhanced features and seamless navigation to
              fully explore our content.
            </p>
          )}
        </div>
        <div className="flex justify-end">
          <Button onClick={close}>Continue</Button>
        </div>
      </Modal.Body>
    </Modal>
  );
}
